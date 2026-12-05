import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Star,
  Package,
  ShieldCheck,
  ThumbsUp,
  MessageSquare,
  Trash2,
  Flag,
  AlertTriangle,
  CornerDownRight
} from 'lucide-react';
import { reviewsApi } from '../../services/apiClient';

export default function ProductInspectReviewsModal({
  isOpen,
  product,
  mode = 'dealer', // 'dealer' | 'admin'
  onClose
}) {
  const [reviewsData, setReviewsData] = useState({
    averageRating: 0,
    totalReviews: 0,
    reviews: []
  });
  const [loading, setLoading] = useState(false);
  const [requestTarget, setRequestTarget] = useState(null); // { type: 'review' | 'reply', reviewId, replyId? }
  const [requestReason, setRequestReason] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [notice, setNotice] = useState('');

  const productId = product?._id || product?.id;

  const loadReviews = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const data = await reviewsApi.getByProduct(productId);
      if (data) setReviewsData(data);
    } catch {
      setReviewsData({ averageRating: 0, totalReviews: 0, reviews: [] });
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    if (isOpen && productId) {
      setNotice('');
      setRequestTarget(null);
      setRequestReason('');
      loadReviews();
    }
  }, [isOpen, productId, loadReviews]);

  if (!isOpen || !product) return null;

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleSubmitDeleteRequest = async (e) => {
    e.preventDefault();
    if (!requestTarget) return;
    const key = requestTarget.replyId ? `req-rep-${requestTarget.replyId}` : `req-rev-${requestTarget.reviewId}`;
    setBusyKey(key);
    try {
      if (requestTarget.type === 'reply') {
        await reviewsApi.requestDeleteReply(requestTarget.reviewId, requestTarget.replyId, requestReason);
        showNotice('Comment deletion request sent to Admin.');
      } else {
        await reviewsApi.requestDelete(requestTarget.reviewId, requestReason);
        showNotice('Review deletion request sent to Admin.');
      }
      setRequestTarget(null);
      setRequestReason('');
      await loadReviews();
    } catch (err) {
      showNotice(err.message || 'Unable to send deletion request.');
    } finally {
      setBusyKey('');
    }
  };

  const handleAdminDeleteReview = async (reviewId) => {
    setBusyKey(`del-rev-${reviewId}`);
    try {
      await reviewsApi.remove(reviewId);
      showNotice('Review deleted permanently.');
      await loadReviews();
    } catch (err) {
      showNotice(err.message || 'Failed to delete review.');
    } finally {
      setBusyKey('');
    }
  };

  const handleAdminDeleteReply = async (reviewId, replyId) => {
    setBusyKey(`del-rep-${replyId}`);
    try {
      await reviewsApi.deleteReply(reviewId, replyId);
      showNotice('Comment deleted permanently.');
      await loadReviews();
    } catch (err) {
      showNotice(err.message || 'Failed to delete comment.');
    } finally {
      setBusyKey('');
    }
  };

  const handleAdminRejectReview = async (reviewId) => {
    setBusyKey(`rej-rev-${reviewId}`);
    try {
      await reviewsApi.rejectDelete(reviewId);
      showNotice('Review deletion request rejected.');
      await loadReviews();
    } catch (err) {
      showNotice(err.message || 'Failed to reject request.');
    } finally {
      setBusyKey('');
    }
  };

  const handleAdminRejectReply = async (reviewId, replyId) => {
    setBusyKey(`rej-rep-${replyId}`);
    try {
      await reviewsApi.rejectDeleteReply(reviewId, replyId);
      showNotice('Comment deletion request rejected.');
      await loadReviews();
    } catch (err) {
      showNotice(err.message || 'Failed to reject request.');
    } finally {
      setBusyKey('');
    }
  };

  const reviews = reviewsData.reviews || [];
  const price = Number(product.price || 0);
  const mrp = Number(product.mrp || product.originalPrice || price);
  const prodImg = product.image || (Array.isArray(product.images) ? product.images[0] : '') || '/images/prod-tractor.png';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#012D1D]/55 backdrop-blur-xs" onClick={onClose} />

      <div className="relative bg-white rounded-2xl border border-[#C1C8C2]/60 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden z-10">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-[#F3FCF3]/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#012D1D] text-white flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[#151D18] truncate">
                Inspect Product &amp; Customer Reviews
              </h3>
              <p className="text-xs text-[#717973] truncate">
                {mode === 'admin'
                  ? 'Admin Moderation View — Inspect details and delete reviews or comments'
                  : 'Dealer View — Inspect details and request Admin deletion for policy-violating reviews'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Close inspect modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {notice && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              {notice}
            </div>
          )}

          {/* Product Details Summary */}
          <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-neutral-50 border border-neutral-200/80">
            <img
              src={prodImg}
              alt={product.name}
              onError={(e) => { e.target.src = '/images/prod-tractor.png'; }}
              className="w-24 h-24 rounded-xl object-cover border border-neutral-200 bg-white shrink-0"
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold text-[#151D18]">{product.name}</span>
                {product.sku && (
                  <span className="text-[11px] font-mono bg-white border border-gray-200 px-2 py-0.5 rounded text-gray-600">
                    {product.sku}
                  </span>
                )}
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E9F3ED] text-[#1B4332]">
                  {product.status || 'Active'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
                <span>
                  Category: <strong className="text-gray-800">{product.categoryName || product.category || 'General'}</strong>
                </span>
                <span>•</span>
                <span>
                  Price: <strong className="text-[#012D1D]">₹{price.toLocaleString('en-IN')}</strong>
                  {mrp > price && <span className="line-through text-gray-400 ml-1">₹{mrp.toLocaleString('en-IN')}</span>}
                </span>
                <span>•</span>
                <span>
                  Stock: <strong className="text-gray-800">{product.stock ?? 0} units</strong>
                </span>
              </div>

              {product.description && (
                <p className="text-xs text-gray-600 line-clamp-2 pt-1">{product.description}</p>
              )}
            </div>
          </div>

          {/* Reviews & Comments Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-[#151D18]">
                  Customer Reviews ({reviewsData.totalReviews ?? reviews.length})
                </h4>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {reviews.length > 0 ? Number(reviewsData.averageRating || 0).toFixed(1) : '0.0'}
                </span>
              </div>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-gray-500">Loading product reviews...</div>
            ) : reviews.length === 0 ? (
              <div className="py-8 rounded-2xl bg-neutral-50 border border-neutral-200/80 text-center text-xs text-gray-500">
                No customer reviews submitted for this product yet.
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className={`p-4 rounded-2xl border bg-white space-y-2.5 ${
                      rev.deleteRequested ? 'border-amber-300 bg-amber-50/20' : 'border-neutral-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-gray-900">{rev.authorName}</span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <ShieldCheck className="w-3 h-3" /> Verified Buyer
                          </span>
                          {rev.deleteRequested && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                              <AlertTriangle className="w-3 h-3" />
                              Deletion Requested{rev.deleteRequestReason ? `: ${rev.deleteRequestReason}` : ''}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 mt-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < rev.rating ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {mode === 'admin' ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {rev.deleteRequested && (
                            <button
                              type="button"
                              disabled={busyKey === `rej-rev-${rev.id}`}
                              onClick={() => handleAdminRejectReview(rev.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              <span>{busyKey === `rej-rev-${rev.id}` ? 'Rejecting...' : 'Reject Request'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyKey === `del-rev-${rev.id}`}
                            onClick={() => handleAdminDeleteReview(rev.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{busyKey === `del-rev-${rev.id}` ? 'Deleting...' : 'Delete Review'}</span>
                          </button>
                        </div>
                      ) : !rev.deleteRequested ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRequestTarget({ type: 'review', reviewId: rev.id });
                            setRequestReason('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>Request Admin Delete</span>
                        </button>
                      ) : null}
                    </div>

                    <p className="text-xs text-gray-700 leading-relaxed">{rev.comment}</p>

                    <div className="flex items-center gap-4 text-[11px] text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="w-3 h-3" /> {rev.likesCount || 0} Likes
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" /> {rev.replies?.length || 0} Comments
                      </span>
                    </div>

                    {/* Inline Reason Form for Dealer Review Delete Request */}
                    {mode === 'dealer' &&
                      requestTarget?.type === 'review' &&
                      requestTarget.reviewId === rev.id && (
                        <form onSubmit={handleSubmitDeleteRequest} className="flex items-center gap-2 pt-2">
                          <input
                            type="text"
                            value={requestReason}
                            onChange={(e) => setRequestReason(e.target.value)}
                            placeholder="Reason for Admin to delete this review (optional)..."
                            className="flex-1 px-3 py-1.5 text-xs border border-amber-300 rounded-xl focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={busyKey === `req-rev-${rev.id}`}
                            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            Send to Admin
                          </button>
                          <button
                            type="button"
                            onClick={() => setRequestTarget(null)}
                            className="px-2.5 py-1.5 rounded-xl bg-gray-100 text-gray-600 text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </form>
                      )}

                    {/* Replies / Comments List */}
                    {rev.replies && rev.replies.length > 0 && (
                      <div className="mt-2 pl-4 border-l-2 border-gray-200 space-y-2">
                        {rev.replies.map((rep) => (
                          <div
                            key={rep.id}
                            className={`p-2.5 rounded-xl text-xs space-y-1.5 ${
                              rep.deleteRequested ? 'bg-amber-50 border border-amber-200' : 'bg-neutral-50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5 font-bold text-gray-800">
                                <CornerDownRight className="w-3.5 h-3.5 text-gray-400" />
                                <span>{rep.authorName}</span>
                                {rep.deleteRequested && (
                                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                                    Delete Requested{rep.deleteRequestReason ? `: ${rep.deleteRequestReason}` : ''}
                                  </span>
                                )}
                              </div>

                              {mode === 'admin' ? (
                                <div className="flex items-center gap-1.5">
                                  {rep.deleteRequested && (
                                    <button
                                      type="button"
                                      disabled={busyKey === `rej-rep-${rep.id}`}
                                      onClick={() => handleAdminRejectReply(rev.id, rep.id)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 text-[10px] font-bold cursor-pointer"
                                    >
                                      <span>Reject</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={busyKey === `del-rep-${rep.id}`}
                                    onClick={() => handleAdminDeleteReply(rev.id, rep.id)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Delete Comment</span>
                                  </button>
                                </div>
                              ) : !rep.deleteRequested ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRequestTarget({ type: 'reply', reviewId: rev.id, replyId: rep.id });
                                    setRequestReason('');
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold cursor-pointer"
                                >
                                  <Flag className="w-3 h-3" />
                                  <span>Request Delete</span>
                                </button>
                              ) : null}
                            </div>
                            <p className="text-gray-700">{rep.comment}</p>

                            {mode === 'dealer' &&
                              requestTarget?.type === 'reply' &&
                              requestTarget.replyId === rep.id && (
                                <form onSubmit={handleSubmitDeleteRequest} className="flex items-center gap-2 pt-1">
                                  <input
                                    type="text"
                                    value={requestReason}
                                    onChange={(e) => setRequestReason(e.target.value)}
                                    placeholder="Reason for Admin to delete this comment..."
                                    className="flex-1 px-2.5 py-1 text-xs border border-amber-300 rounded-lg focus:outline-none"
                                  />
                                  <button
                                    type="submit"
                                    disabled={busyKey === `req-rep-${rep.id}`}
                                    className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    Send
                                  </button>
                                </form>
                              )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
