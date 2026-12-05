import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Star, Search, ThumbsUp, MessageSquare, ShieldCheck, Eye, Flag, AlertTriangle, CornerDownRight } from 'lucide-react';
import DealerLayout from '../../components/dealer/DealerLayout';
import DealerPageHeader from '../../components/dealer/DealerPageHeader';
import { reviewsApi } from '../../services/apiClient';

export default function DealerReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [starFilter, setStarFilter] = useState('All');
  const [requestTarget, setRequestTarget] = useState(null);
  const [requestReason, setRequestReason] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [notice, setNotice] = useState('');

  const loadReviews = useCallback(() => {
    setLoading(true);
    reviewsApi.getDealerReviews()
      .then((data) => {
        setReviews(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        setReviews([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmitDeleteRequest = async (e) => {
    e.preventDefault();
    if (!requestTarget) return;
    const key = requestTarget.replyId ? `rep-${requestTarget.replyId}` : `rev-${requestTarget.reviewId}`;
    setBusyKey(key);
    try {
      if (requestTarget.type === 'reply') {
        await reviewsApi.requestDeleteReply(requestTarget.reviewId, requestTarget.replyId, requestReason);
        setNotice('Comment deletion request sent to Admin.');
      } else {
        await reviewsApi.requestDelete(requestTarget.reviewId, requestReason);
        setNotice('Review deletion request sent to Admin.');
      }
      setRequestTarget(null);
      setRequestReason('');
      loadReviews();
      setTimeout(() => setNotice(''), 3500);
    } catch (err) {
      setNotice(err.message || 'Could not send deletion request.');
    } finally {
      setBusyKey('');
    }
  };

  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      if (starFilter !== 'All' && Number(r.rating) !== Number(starFilter)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (r.productName || '').toLowerCase().includes(q) ||
          (r.authorName || '').toLowerCase().includes(q) ||
          (r.comment || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [reviews, starFilter, searchQuery]);

  return (
    <DealerLayout>
      <div className="flex flex-col w-full gap-6 max-w-7xl">
        <DealerPageHeader
          title="Product Reviews"
          subtitle="View verified customer ratings and feedback for your products."
        />

        {notice && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            {notice}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-[#C1C8C2]/40 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by product, customer, or comment..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {['All', '5', '4', '3', '2', '1'].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setStarFilter(star)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                  starFilter === star
                    ? 'bg-[#012D1D] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {star === 'All' ? 'All Stars' : `${star} ★`}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#C1C8C2]/40 p-10 text-center text-sm text-gray-500">
            Loading product reviews...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#C1C8C2]/40 p-10 text-center text-sm text-gray-500">
            No customer reviews found for your products yet.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((rev) => (
              <div
                key={rev.id}
                className={`bg-white rounded-2xl border p-5 shadow-2xs flex flex-col gap-3 ${
                  rev.deleteRequested ? 'border-amber-300 bg-amber-50/15' : 'border-[#C1C8C2]/40'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#151D18]">{rev.productName || 'Product'}</span>
                      {rev.productSku && (
                        <span className="text-[11px] font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                          {rev.productSku}
                        </span>
                      )}
                      {rev.deleteRequested && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                          <AlertTriangle className="w-3 h-3" />
                          Deletion Requested{rev.deleteRequestReason ? `: ${rev.deleteRequestReason}` : ''}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-600 mt-1">
                      <span className="font-bold text-gray-800">{rev.authorName}</span>
                      <span className="inline-flex items-center gap-1 text-[10.5px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-semibold">
                        <ShieldCheck className="w-3 h-3" /> Verified Buyer
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {rev.createdAt && (
                      <span className="text-[11px] text-gray-400">
                        {new Date(rev.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    )}
                    {!rev.deleteRequested && (
                      <button
                        type="button"
                        onClick={() => {
                          setRequestTarget({ type: 'review', reviewId: rev.id });
                          setRequestReason('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Request Admin Delete</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  {rev.title && <span className="text-xs font-bold text-gray-900">{rev.title}</span>}
                </div>

                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">{rev.comment}</p>

                {requestTarget?.type === 'review' && requestTarget.reviewId === rev.id && (
                  <form onSubmit={handleSubmitDeleteRequest} className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={requestReason}
                      onChange={(e) => setRequestReason(e.target.value)}
                      placeholder="Reason for Admin to delete this review (optional)..."
                      className="flex-1 px-3 py-2 text-xs border border-amber-300 rounded-xl focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busyKey === `rev-${rev.id}`}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      Send to Admin
                    </button>
                    <button
                      type="button"
                      onClick={() => setRequestTarget(null)}
                      className="px-3 py-2 rounded-xl bg-gray-100 text-gray-600 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </form>
                )}

                <div className="flex items-center gap-4 text-xs text-gray-500 pt-2 border-t border-gray-100">
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="w-3.5 h-3.5" /> {rev.likesCount || 0} Likes
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" /> {rev.replies?.length || 0} Replies
                  </span>
                </div>

                {rev.replies && rev.replies.length > 0 && (
                  <div className="pl-4 border-l-2 border-gray-200 space-y-2">
                    {rev.replies.map((rep) => (
                      <div
                        key={rep.id}
                        className={`p-3 rounded-xl text-xs space-y-1.5 ${
                          rep.deleteRequested ? 'bg-amber-50 border border-amber-200' : 'bg-neutral-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 font-bold text-gray-800">
                            <CornerDownRight className="w-3.5 h-3.5 text-gray-400" />
                            <span>{rep.authorName}</span>
                            {rep.deleteRequested && (
                              <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                                Deletion Requested
                              </span>
                            )}
                          </div>
                          {!rep.deleteRequested && (
                            <button
                              type="button"
                              onClick={() => {
                                setRequestTarget({ type: 'reply', reviewId: rev.id, replyId: rep.id });
                                setRequestReason('');
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10.5px] font-bold cursor-pointer"
                            >
                              <Flag className="w-3 h-3" />
                              <span>Request Delete Comment</span>
                            </button>
                          )}
                        </div>
                        <p className="text-gray-700">{rep.comment}</p>
                        {requestTarget?.type === 'reply' && requestTarget.replyId === rep.id && (
                          <form onSubmit={handleSubmitDeleteRequest} className="flex items-center gap-2 pt-1">
                            <input
                              type="text"
                              value={requestReason}
                              onChange={(e) => setRequestReason(e.target.value)}
                              placeholder="Reason for Admin to delete this comment..."
                              className="flex-1 px-3 py-1.5 text-xs border border-amber-300 rounded-lg focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={busyKey === `rep-${rep.id}`}
                              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer"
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
    </DealerLayout>
  );
}
