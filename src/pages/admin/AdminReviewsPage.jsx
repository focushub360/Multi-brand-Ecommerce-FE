import React, { useState, useEffect, useMemo } from 'react';
import {
  Star,
  Search,
  Trash2,
  ThumbsUp,
  MessageSquare,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  CornerDownRight,
  XCircle
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { reviewsApi } from '../../services/apiClient';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState('');

  const loadRequests = async () => {
    setLoading(true);
    try {
      const data = await reviewsApi.getAdminReviews();
      const list = Array.isArray(data) ? data : [];
      // Strictly keep only reviews or comments that have an active dealer deletion request
      const flaggedOnly = list.filter(
        (r) => r.deleteRequested || (r.replies || []).some((rep) => rep.deleteRequested)
      );
      setReviews(flaggedOnly);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Review Deletion Requests | GROVE Admin';
    loadRequests();
  }, []);

  const showToast = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleDeleteReview = async (reviewId) => {
    setBusyId(`del-rev-${reviewId}`);
    try {
      await reviewsApi.remove(reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      showToast('Review deleted permanently.');
    } catch (err) {
      showToast(err.message || 'Failed to delete review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectReviewRequest = async (reviewId) => {
    setBusyId(`rej-rev-${reviewId}`);
    try {
      const updated = await reviewsApi.rejectDelete(reviewId);
      setReviews((prev) =>
        prev
          .map((r) => (r.id === reviewId ? updated : r))
          .filter((r) => r.deleteRequested || (r.replies || []).some((rep) => rep.deleteRequested))
      );
      showToast('Review deletion request rejected. Review kept.');
    } catch (err) {
      showToast(err.message || 'Failed to reject request.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReply = async (reviewId, replyId) => {
    setBusyId(`del-rep-${replyId}`);
    try {
      const updated = await reviewsApi.deleteReply(reviewId, replyId);
      setReviews((prev) =>
        prev
          .map((r) => (r.id === reviewId ? updated : r))
          .filter((r) => r.deleteRequested || (r.replies || []).some((rep) => rep.deleteRequested))
      );
      showToast('Comment deleted permanently.');
    } catch (err) {
      showToast(err.message || 'Failed to delete comment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectReplyRequest = async (reviewId, replyId) => {
    setBusyId(`rej-rep-${replyId}`);
    try {
      const updated = await reviewsApi.rejectDeleteReply(reviewId, replyId);
      setReviews((prev) =>
        prev
          .map((r) => (r.id === reviewId ? updated : r))
          .filter((r) => r.deleteRequested || (r.replies || []).some((rep) => rep.deleteRequested))
      );
      showToast('Comment deletion request rejected. Comment kept.');
    } catch (err) {
      showToast(err.message || 'Failed to reject comment request.');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (r.productName || '').toLowerCase().includes(q) ||
        (r.authorName || '').toLowerCase().includes(q) ||
        (r.dealerName || '').toLowerCase().includes(q) ||
        (r.comment || '').toLowerCase().includes(q) ||
        (r.deleteRequestReason || '').toLowerCase().includes(q)
      );
    });
  }, [reviews, searchQuery]);

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151D18] tracking-tight">Review Deletion Requests</h1>
          <p className="text-sm text-[#717973] mt-1">
            Review, approve (delete), or reject dealer requests to remove reviews or comments.
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold w-fit flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>{reviews.length} Pending Requests</span>
        </span>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#C1C8C2]/40 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by product, dealer, customer, or reason..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
          />
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#C1C8C2]/40 p-10 text-center text-sm text-gray-500">
          Loading deletion requests...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#C1C8C2]/40 p-10 text-center">
          <p className="text-sm font-bold text-gray-800">No pending deletion requests</p>
          <p className="text-xs text-gray-500 mt-1">
            When a dealer requests Admin deletion for a review or comment, it will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rev) => {
            const flaggedReplies = (rev.replies || []).filter((rep) => rep.deleteRequested);

            return (
              <div
                key={rev.id}
                className="bg-white rounded-2xl border border-amber-300/80 bg-amber-50/10 p-5 shadow-2xs flex flex-col gap-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#151D18]">{rev.productName || 'Product'}</span>
                      {rev.productSku && (
                        <span className="text-[11px] font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                          {rev.productSku}
                        </span>
                      )}
                      {rev.dealerName && (
                        <span className="text-[11px] font-semibold text-[#1B4332] bg-[#E9F3ED] px-2 py-0.5 rounded-full">
                          Seller: {rev.dealerName}
                        </span>
                      )}
                      {rev.deleteRequested && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300">
                          <AlertTriangle className="w-3 h-3" />
                          Review Delete Requested{rev.deleteRequestReason ? `: ${rev.deleteRequestReason}` : ''}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <span className="font-bold text-gray-800">{rev.authorName}</span>
                      <span className="inline-flex items-center gap-1 text-[10.5px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-semibold">
                        <ShieldCheck className="w-3 h-3" /> Verified Buyer
                      </span>
                      <span className="text-gray-400">• Order {rev.orderNumber}</span>
                    </div>
                  </div>

                  {rev.deleteRequested && (
                    <div className="flex items-center gap-2 self-start shrink-0">
                      <button
                        type="button"
                        disabled={busyId === `rej-rev-${rev.id}`}
                        onClick={() => handleRejectReviewRequest(rev.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{busyId === `rej-rev-${rev.id}` ? 'Rejecting...' : 'Reject Request'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `del-rev-${rev.id}`}
                        onClick={() => handleDeleteReview(rev.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{busyId === `del-rev-${rev.id}` ? 'Deleting...' : 'Delete Review'}</span>
                      </button>
                    </div>
                  )}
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
                </div>

                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">{rev.comment}</p>

                <div className="flex items-center gap-4 text-xs text-gray-500 pt-2 border-t border-gray-100">
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="w-3.5 h-3.5" /> {rev.likesCount || 0} Likes
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" /> {rev.replies?.length || 0} Replies
                  </span>
                  {rev.createdAt && (
                    <span className="ml-auto text-[11px] text-gray-400">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </div>

                {flaggedReplies.length > 0 && (
                  <div className="pl-4 border-l-2 border-amber-300 space-y-2">
                    {flaggedReplies.map((rep) => (
                      <div key={rep.id} className="p-3 rounded-xl text-xs bg-amber-50 border border-amber-200 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 font-bold text-gray-800 flex-wrap">
                            <CornerDownRight className="w-3.5 h-3.5 text-gray-400" />
                            <span>{rep.authorName}</span>
                            <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                              Comment Delete Requested{rep.deleteRequestReason ? `: ${rep.deleteRequestReason}` : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === `rej-rep-${rep.id}`}
                              onClick={() => handleRejectReplyRequest(rev.id, rep.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Reject</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === `del-rep-${rep.id}`}
                              onClick={() => handleDeleteReply(rev.id, rep.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete Comment</span>
                            </button>
                          </div>
                        </div>
                        <p className="text-gray-700">{rep.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
