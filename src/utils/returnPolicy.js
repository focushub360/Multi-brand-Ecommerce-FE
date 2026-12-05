export const RETURNABLE_TYPE_OPTIONS = [
  { value: 'RETURN_AND_REFUND', label: 'Return & Refund', shortLabel: 'Return & Refund' },
  { value: 'REPLACEMENT_ONLY', label: 'Replacement Only', shortLabel: 'Replacement Only' },
  { value: 'DAMAGED_ONLY', label: 'Damaged / Defective Item Only', shortLabel: 'Damaged / Defective Only' }
];

export const RETURN_TYPE_OPTIONS = [
  ...RETURNABLE_TYPE_OPTIONS,
  { value: 'NO_RETURN', label: 'No Returns (Final Sale)', shortLabel: 'No Returns' }
];

export const RETURN_WINDOW_OPTIONS = [3, 7, 10, 15, 30];

export function normalizeReturnPolicy(policy) {
  const validTypes = ['NO_RETURN', 'DAMAGED_ONLY', 'REPLACEMENT_ONLY', 'RETURN_AND_REFUND'];
  const rawList = Array.isArray(policy?.allowedReturnTypes)
    ? policy.allowedReturnTypes.filter((t) => validTypes.includes(t))
    : [];
  const fallbackType = validTypes.includes(policy?.returnType) ? policy.returnType : 'RETURN_AND_REFUND';
  const uniqueTypes = [...new Set(rawList.length > 0 ? rawList : [fallbackType])];

  if (uniqueTypes.includes('NO_RETURN')) {
    return { returnType: 'NO_RETURN', allowedReturnTypes: ['NO_RETURN'], allowedReturnReasons: [], returnWindowDays: 0 };
  }

  const returnType = validTypes.includes(policy?.returnType) && uniqueTypes.includes(policy.returnType)
    ? policy.returnType
    : uniqueTypes[0];
  const allowedReturnReasons = Array.isArray(policy?.allowedReturnReasons)
    ? [...new Set(policy.allowedReturnReasons.map((r) => String(r || '').trim()).filter(Boolean))]
    : [];
  const days = Number(policy?.returnWindowDays);
  const returnWindowDays = Number.isFinite(days) && days > 0 ? Math.min(90, Math.round(days)) : 7;
  return { returnType, allowedReturnTypes: uniqueTypes, allowedReturnReasons, returnWindowDays };
}

export function getReturnOptionLabel(type) {
  return RETURN_TYPE_OPTIONS.find((o) => o.value === type)?.shortLabel || 'Return & Refund';
}

export function formatReturnPolicyLabel(policy) {
  const { returnType, allowedReturnTypes, returnWindowDays } = normalizeReturnPolicy(policy);
  if (returnType === 'NO_RETURN') {
    return {
      badge: 'No Returns',
      title: 'Non-Returnable Product',
      detail: 'This item is final sale and not eligible for return or replacement.'
    };
  }
  const labels = allowedReturnTypes.map(getReturnOptionLabel);
  const joined = labels.join(' • ');
  return {
    badge: `${returnWindowDays} Days ${joined}`,
    title: `${returnWindowDays}-Day ${joined}`,
    detail: `Eligible within ${returnWindowDays} days of delivery for: ${labels.join(', ')}.`
  };
}

export const CUSTOMER_CANCEL_REASONS = [
  'Ordered by mistake',
  'Found a better price elsewhere',
  'Delivery taking longer than expected',
  'Need to change delivery address or contact',
  'Change in requirement',
  'Other'
];

export const DAMAGE_ONLY_RETURN_REASONS = [
  'Damaged product received',
  'Defective / Not working properly',
  'Wrong item or variant delivered',
  'Missing parts or accessories'
];

export const GENERAL_RETURN_REASONS = [
  ...DAMAGE_ONLY_RETURN_REASONS,
  'Product quality not as expected',
  'Size / specification does not match requirement',
  'No longer needed'
];

export function getReturnReasonsForPolicy(returnType, policy = null) {
  if (Array.isArray(policy?.allowedReturnReasons) && policy.allowedReturnReasons.length > 0) {
    return policy.allowedReturnReasons;
  }
  if (returnType === 'DAMAGED_ONLY') {
    return DAMAGE_ONLY_RETURN_REASONS;
  }
  return GENERAL_RETURN_REASONS;
}

export function isWithinReturnWindow(deliveredAt, returnWindowDays) {
  const days = Number(returnWindowDays || 0);
  if (days <= 0) return false;
  if (!deliveredAt) return true;
  const elapsedDays = (Date.now() - new Date(deliveredAt).getTime()) / (1000 * 60 * 60 * 24);
  return elapsedDays <= days;
}

