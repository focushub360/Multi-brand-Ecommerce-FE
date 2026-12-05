import React, { useState } from 'react';
import { RotateCcw, AlertCircle, X } from 'lucide-react';
import {
  normalizeReturnPolicy,
  formatReturnPolicyLabel,
  getReturnOptionLabel,
  getReturnReasonsForPolicy,
  isWithinReturnWindow
} from '../../utils/returnPolicy';

export function DeliveredItemReturnAction({ item, deliveredAt, onOpenReturn }) {
  const policy = normalizeReturnPolicy(item?.returnPolicy);

  if (item?.returnStatus && item.returnStatus !== 'None') {
    return (
      <span
        title={item.returnReason ? `Reason: ${item.returnReason}` : ''}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold"
      >
        <RotateCcw className="w-3 h-3" />
        <span>Return {item.returnStatus}</span>
      </span>
    );
  }

  if (policy.returnType === 'NO_RETURN' || policy.returnWindowDays <= 0) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-neutral-100 border border-neutral-200 text-neutral-500 text-[11px] font-semibold">
        No Return
      </span>
    );
  }

  if (!isWithinReturnWindow(deliveredAt, policy.returnWindowDays)) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-neutral-100 border border-neutral-200 text-neutral-500 text-[11px] font-semibold">
        Return Window Closed
      </span>
    );
  }

  const allowedTypes = policy.allowedReturnTypes || [policy.returnType];
  const buttonLabel =
    allowedTypes.length > 1
      ? `Return / Replace (${policy.returnWindowDays}d)`
      : policy.returnType === 'REPLACEMENT_ONLY'
      ? `Replace (${policy.returnWindowDays}d)`
      : policy.returnType === 'DAMAGED_ONLY'
      ? `Return (${policy.returnWindowDays}d Damaged Only)`
      : `Return (${policy.returnWindowDays}d)`;

  return (
    <button
      type="button"
      onClick={() => onOpenReturn(item)}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#012D1D]/20 bg-white hover:bg-[#F3FCF3] text-[#012D1D] text-xs font-bold transition-colors cursor-pointer"
    >
      <RotateCcw className="w-3.5 h-3.5" />
      <span>{buttonLabel}</span>
    </button>
  );
}

export default function OrderReturnModal({
  target,
  onClose,
  onSubmit,
  isSubmitting = false,
  error = ''
}) {
  const policy = normalizeReturnPolicy(target?.item?.returnPolicy);
  const policyText = formatReturnPolicyLabel(policy);
  const allowedOptions = (policy.allowedReturnTypes || [policy.returnType]).filter((t) => t !== 'NO_RETURN');
  const [selectedAction, setSelectedAction] = useState(allowedOptions[0] || 'RETURN_AND_REFUND');
  const reasons = getReturnReasonsForPolicy(selectedAction, policy);

  const [reason, setReason] = useState(reasons[0] || '');
  const [comments, setComments] = useState('');

  if (!target?.item) return null;

  const handleActionChange = (nextAction) => {
    setSelectedAction(nextAction);
    const nextReasons = getReturnReasonsForPolicy(nextAction, policy);
    if (!nextReasons.includes(reason)) {
      setReason(nextReasons[0] || '');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim() || isSubmitting) return;
    onSubmit({
      orderId: target.orderId,
      productId: target.item.id || target.item.itemId,
      requestedAction: selectedAction,
      reason: reason.trim(),
      comments: comments.trim()
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-gray-900">Return / Replace Item</h3>
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{target.item.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-[#F8FAF5] border border-neutral-200 text-xs">
          <div className="font-bold text-[#012D1D]">{policyText.title}</div>
          <div className="text-neutral-600 mt-0.5">{policyText.detail}</div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
            Select Return Option
          </label>
          <div className="flex flex-wrap gap-2">
            {allowedOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleActionChange(opt)}
                className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  selectedAction === opt
                    ? 'bg-[#012D1D] text-white border-[#012D1D]'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {getReturnOptionLabel(opt)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
            Select Return Reason
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full p-2.5 text-xs rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          >
            {reasons.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
            Additional Comments (Optional)
          </label>
          <textarea
            rows={2}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="Describe the issue (e.g. broken seal, scratch on screen)..."
            className="w-full p-2.5 text-xs rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-bold text-white bg-[#012D1D] hover:bg-[#1B4332] rounded-lg shadow-sm cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Return Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
