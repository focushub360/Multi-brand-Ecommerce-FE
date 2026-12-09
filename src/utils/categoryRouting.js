import { categoriesApi } from '../services/apiClient';

/**
 * Maps any built-in category slug, name, or icon (even after Admin rename)
 * back to its canonical built-in UI key and route.
 */
export function resolveBuiltInCategoryKey(slugOrName = '', iconName = '') {
  const s = String(slugOrName || '').toLowerCase();
  const icon = String(iconName || '').toLowerCase();

  if (
    s.includes('agri') ||
    s.includes('farm') ||
    s.includes('crop') ||
    s.includes('seed') ||
    icon === 'sprout' ||
    icon === 'wheat'
  ) {
    return 'agriculture';
  }

  if (
    s.includes('electr') ||
    s.includes('gadget') ||
    s.includes('sensor') ||
    s.includes('iot') ||
    icon === 'smartphone' ||
    icon === 'cpu'
  ) {
    return 'electronics';
  }

  if (
    s.includes('auto') ||
    s.includes('spare') ||
    s.includes('vehicle') ||
    s.includes('motor') ||
    icon === 'cog' ||
    icon === 'car'
  ) {
    return 'automotive';
  }

  if (
    s.includes('grocer') ||
    s.includes('food') ||
    s.includes('pantry') ||
    icon === 'shoppingbasket'
  ) {
    return 'groceries';
  }

  return '';
}

export function getBuiltInCategoryPath(slugOrName = '', iconName = '') {
  const key = resolveBuiltInCategoryKey(slugOrName, iconName);
  return key ? `/${key}` : '/';
}

/**
 * Fetch live Active subcategories from MongoDB for a given built-in category key,
 * name, or slug (e.g., 'agriculture', 'electronics', 'automotive', 'groceries').
 */
export async function fetchLiveSubcategoriesForKey(categoryHint = '') {
  const res = await categoriesApi.getAll();
  const raw = res?.data || res?.categories || (Array.isArray(res) ? res : []);
  if (!Array.isArray(raw) || raw.length === 0) return { category: null, subcategories: [] };

  const targetKey = resolveBuiltInCategoryKey(categoryHint);
  const hintLower = String(categoryHint || '').trim().toLowerCase();

  const matched =
    raw.find((c) => {
      const cName = String(c.name || '').trim().toLowerCase();
      const cSlug = String(c.slug || '').trim().toLowerCase();
      if (hintLower && (cName === hintLower || cSlug === hintLower)) return true;
      if (targetKey) {
        return resolveBuiltInCategoryKey(cSlug || cName, c.icon) === targetKey;
      }
      return false;
    }) || null;

  if (!matched) return { category: null, subcategories: [] };

  const activeSubDocs = (matched.subcategories || [])
    .filter((s) => (typeof s === 'string' ? true : s.status !== 'Inactive'));

  const subcategoryItems = activeSubDocs
    .map((s) =>
      typeof s === 'string'
        ? { name: s.trim(), image: '' }
        : { name: String(s.name || '').trim(), image: s.image || '' }
    )
    .filter((s) => Boolean(s.name));

  return {
    category: matched,
    subcategories: subcategoryItems.map((s) => s.name),
    subcategoryItems
  };
}

/**
 * Merges static preset subcategory cards with live DB subcategories so newly
 * added Admin subcategories (and their uploaded banner photos) appear on the storefront.
 */
export function mergeSubcategoryCards(presetItems = [], liveSubcategories = [], fallbackImage = '/images/card-agri.png') {
  if (!Array.isArray(liveSubcategories) || liveSubcategories.length === 0) {
    return presetItems;
  }

  const presetMap = new Map(
    presetItems.map((item) => [String(item.id || item.title).toLowerCase(), item])
  );

  return liveSubcategories.map((entry) => {
    const subName = typeof entry === 'string' ? entry : String(entry?.name || '').trim();
    const subImage = typeof entry === 'string' ? '' : String(entry?.image || '').trim();
    const existing = presetMap.get(subName.toLowerCase());
    if (existing) {
      return subImage ? { ...existing, image: subImage, fallback: subImage } : existing;
    }
    const resolvedImg = subImage || fallbackImage;
    return {
      id: subName,
      title: subName,
      image: resolvedImg,
      fallback: fallbackImage
    };
  });
}

export const CATEGORY_CARD_THEMES = {
  agriculture: {
    bg: '#EDF0D9',
    border: '#D5DDB5',
    titleColor: '#0A3325',
    accentBg: '#0A3325',
    pillBg: '#DCE3C2',
    pillText: '#183B20',
  },
  automotive: {
    bg: '#F9E4E1',
    border: '#EFC9C4',
    titleColor: '#3D1412',
    accentBg: '#C23631',
    pillBg: '#F2CDC7',
    pillText: '#A82420',
  },
  electronics: {
    bg: '#F5F2EC',
    border: '#E3DDD0',
    titleColor: '#141414',
    accentBg: '#171717',
    pillBg: '#E8E2D6',
    pillText: '#333333',
  },
  groceries: {
    bg: '#FEF3E2',
    border: '#F5DDB6',
    titleColor: '#78350F',
    accentBg: '#C26D00',
    pillBg: '#FDE68A',
    pillText: '#78350F',
  },
};

export function getCategoryCardTheme(valueOrKey) {
  const key = CATEGORY_CARD_THEMES[valueOrKey]
    ? valueOrKey
    : resolveBuiltInCategoryKey(valueOrKey) || 'agriculture';
  return CATEGORY_CARD_THEMES[key] || CATEGORY_CARD_THEMES.agriculture;
}
