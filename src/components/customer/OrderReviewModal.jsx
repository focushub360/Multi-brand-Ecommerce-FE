import React, { useState, useEffect } from 'react';
import { Star, X, Trash2 } from 'lucide-react';

export default function OrderReviewModal({
  isOpen,
  item,
  existingReview,
  isSubmitting = false,
  error = '',
  onClose,
  onSubmit,
  onDelete
}) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setRating(existingReview?.rating || 5);
      setHoverRating(0);
      setComment(existingReview?.comment || '');
      setLocalError('');
    }
  }, [isOpen, existingReview]);

  if (!isOpen || !item) return null;

  const activeStars = hoverRating || rating;
  const ratingLabels = {
    1: 'Very Poor',
    2: 'Fair',
    3: 'Good',
    4: 'Very Good',
    5: 'Excellent'
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      setLocalError('Please write a short review about your experience.');
      return;
    }
    setLocalError('');
    onSubmit({
      reviewId: existingReview?.id || null,
      productId: item.productId || item.product || item.id,
      rating,
      title: '',
      comment: comment.trim()
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-100">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-gray-900">
              {existingReview ? 'Edit Your Review' : 'Rate & Review Product'}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5 truncate">{item.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Interactive Star Picker */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Your Rating
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="p-1 transition-transform hover:scale-110 focus:outline-none cursor-pointer"
                  aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                >
                  <Star
                    className={`w-7 h-7 transition-colors ${
                      star <= activeStars
                        ? 'fill-amber-400 text-amber-400'
                        : 'fill-gray-100 text-gray-300'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs font-bold text-[#1B4332] bg-[#E9F3ED] px-2.5 py-1 rounded-full">
                {ratingLabels[activeStars]}
              </span>
            </div>
          </div>

          {/* Review Comment */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              Written Review
            </label>
            <textarea
              rows={4}
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share what you liked or disliked about this product..."
              className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332]"
            />
          </div>

          {(localError || error) && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
              {localError || error}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            {existingReview && onDelete ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onDelete(existingReview.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-bold text-white bg-[#1B4332] hover:bg-[#012D1D] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : existingReview ? 'Update Review' : 'Submit Review'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
