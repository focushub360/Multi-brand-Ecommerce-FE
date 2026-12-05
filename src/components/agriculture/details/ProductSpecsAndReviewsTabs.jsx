import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { 
  Star, 
  CheckCircle2, 
  FileText, 
  Sliders, 
  MessageSquare, 
  ThumbsUp, 
  ShieldCheck,
  Calendar,
  Check,
  Pencil,
  Trash2,
  Send,
  CornerDownRight
} from 'lucide-react';
import { reviewsApi } from '../../../services/apiClient';
import { getStoredCustomer, getStoredDealer } from '../../../utils/auth';
import { getStoredAdmin } from '../../../utils/adminAuth';
import OrderReviewModal from '../../customer/OrderReviewModal';

export default function ProductSpecsAndReviewsTabs({ product, reviewsRef, onReviewsLoaded }) {
  const [activeTab, setActiveTab] = useState('specs');
  const [reviewsData, setReviewsData] = useState({
    averageRating: Number(product.rating || 0),
    totalReviews: Number(product.reviewCount || 0),
    distribution: [5, 4, 3, 2, 1].map((star) => ({ star, count: 0, pct: 0 })),
    reviews: []
  });
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [actionNotice, setActionNotice] = useState('');
  const [openReplyId, setOpenReplyId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [postingReplyId, setPostingReplyId] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const customer = getStoredCustomer();
  const dealer = getStoredDealer();
  const admin = getStoredAdmin();
  const isLoggedIn = Boolean(customer || dealer || admin);
  const isAdmin = Boolean(admin);

  const specs = product.specifications || {};
  const agri = product.agricultureDetails || {};

  const loadProductReviews = useCallback(async () => {
    if (!product?.id) return;
    setLoadingReviews(true);
    try {
      const data = await reviewsApi.getByProduct(product.id);
      if (data) {
        setReviewsData(data);
        if (onReviewsLoaded) onReviewsLoaded(data);
      }
    } catch {
      // Keep existing state if backend is unreachable
    } finally {
      setLoadingReviews(false);
    }
  }, [product?.id]);

  useEffect(() => {
    loadProductReviews();
  }, [loadProductReviews]);

  const showNotice = (msg) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(''), 3500);
  };

  const handleLikeClick = async (reviewId) => {
    if (!isLoggedIn) {
      showNotice('Please sign in to like reviews.');
      return;
    }
    try {
      const updated = await reviewsApi.toggleLike(reviewId);
      setReviewsData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId
            ? { ...r, likesCount: updated.likesCount, likedByMe: updated.likedByMe }
            : r
        )
      }));
    } catch (err) {
      showNotice(err.message || 'Could not update like.');
    }
  };

  const handleSubmitReply = async (e, reviewId) => {
    e.preventDefault();
    if (!isLoggedIn) {
      showNotice('Please sign in to reply to reviews.');
      return;
    }
    if (!replyText.trim()) return;
    setPostingReplyId(reviewId);
    try {
      const updatedReview = await reviewsApi.addReply(reviewId, replyText.trim());
      setReviewsData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) => (r.id === reviewId ? updatedReview : r))
      }));
      setReplyText('');
      setOpenReplyId(null);
    } catch (err) {
      showNotice(err.message || 'Could not post reply.');
    } finally {
      setPostingReplyId(null);
    }
  };

  const handleEditSubmit = async ({ reviewId, rating, title, comment }) => {
    if (!reviewId) return;
    setIsSavingEdit(true);
    setEditError('');
    try {
      await reviewsApi.update(reviewId, { rating, title, comment });
      setEditTarget(null);
      await loadProductReviews();
      showNotice('Review updated.');
    } catch (err) {
      setEditError(err.message || 'Unable to update review.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await reviewsApi.remove(reviewId);
      setEditTarget(null);
      await loadProductReviews();
      showNotice('Review deleted.');
    } catch (err) {
      showNotice(err.message || 'Unable to delete review.');
    }
  };

  const reviews = reviewsData.reviews || [];
  const avgRating = reviewsData.averageRating ?? 0;
  const totalReviews = reviewsData.totalReviews ?? reviews.length;
  const distribution = reviewsData.distribution || [5, 4, 3, 2, 1].map((star) => ({ star, count: 0, pct: 0 }));

  return (
    <section ref={reviewsRef} className="w-full bg-white rounded-[20px] sm:rounded-[24px] border border-neutral-200/90 shadow-2xs overflow-hidden mt-8 sm:mt-10">
      {/* Tab Navigation Header */}
      <div className="flex items-center border-b border-neutral-200 bg-neutral-50/70 px-2 sm:px-8 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('specs')}
          className={`py-3 sm:py-4 px-3 sm:px-6 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 sm:gap-2 ${
            activeTab === 'specs'
              ? 'border-[#1B4332] text-[#1B4332] bg-white -mb-[1px]'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Technical Specifications</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('description')}
          className={`py-3 sm:py-4 px-3 sm:px-6 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 sm:gap-2 ${
            activeTab === 'description'
              ? 'border-[#1B4332] text-[#1B4332] bg-white -mb-[1px]'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Product Details &amp; Guide</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reviews')}
          className={`py-3 sm:py-4 px-3 sm:px-6 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 sm:gap-2 ${
            activeTab === 'reviews'
              ? 'border-[#1B4332] text-[#1B4332] bg-white -mb-[1px]'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Verified Reviews ({reviews.length})</span>
        </button>
      </div>

      {/* Tab Content Panes */}
      <div className="p-3.5 sm:p-8">
        {/* 1. Technical Specifications Tab */}
        {activeTab === 'specs' && (
          <div className="flex flex-col gap-5 sm:gap-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#081C15] mb-1 sm:mb-2">
                Technical Specifications for {product.name}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-500">
                Detailed manufacturer and field engineering parameters tested for agricultural suitability.
              </p>
            </div>

            {/* General Specs Table */}
            <div className="border border-neutral-200 rounded-[16px] overflow-x-auto max-w-full">
              <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[280px]">
                <tbody>
                  <tr className="bg-neutral-50 border-b border-neutral-200">
                    <td className="py-3 px-4 font-bold text-neutral-600 w-1/3">Category</td>
                    <td className="py-3 px-4 font-semibold text-neutral-900">{product.category}</td>
                  </tr>
                  <tr className="border-b border-neutral-200">
                    <td className="py-3 px-4 font-bold text-neutral-600">Brand / OEM</td>
                    <td className="py-3 px-4 font-semibold text-neutral-900">{product.brand || 'GROVE Agro'}</td>
                  </tr>
                  <tr className="bg-neutral-50 border-b border-neutral-200">
                    <td className="py-3 px-4 font-bold text-neutral-600">Model SKU</td>
                    <td className="py-3 px-4 font-semibold text-neutral-900">{product.id.toUpperCase()}</td>
                  </tr>
                  <tr className="border-b border-neutral-200">
                    <td className="py-3 px-4 font-bold text-neutral-600">Warranty</td>
                    <td className="py-3 px-4 font-semibold text-neutral-900">{product.warranty || '2 Years Standard OEM Warranty'}</td>
                  </tr>

                  {/* Dynamic Technical Specs from JSON */}
                  {Object.entries(specs).map(([key, val], idx) => (
                    <tr 
                      key={key} 
                      className={`border-b border-neutral-200 last:border-b-0 ${idx % 2 === 0 ? 'bg-neutral-50' : 'bg-white'}`}
                    >
                      <td className="py-3 px-4 font-bold text-neutral-600">{key}</td>
                      <td className="py-3 px-4 font-semibold text-neutral-900">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Category-Specific Agronomic Attributes Table */}
            {agri && Object.keys(agri).length > 1 && (
              <div>
                <h4 className="text-sm font-bold text-[#1B4332] uppercase tracking-wider mb-3">
                  Agronomic &amp; Field Usage Parameters
                </h4>
                <div className="border border-neutral-200 rounded-[16px] overflow-x-auto max-w-full">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[280px]">
                    <tbody>
                      {Object.entries(agri)
                        .filter(([k]) => k !== 'categoryType')
                        .map(([key, val], idx) => {
                          // Format camelCase to Title Case
                          const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
                          return (
                            <tr 
                              key={key} 
                              className={`border-b border-neutral-200 last:border-b-0 ${idx % 2 === 0 ? 'bg-neutral-50' : 'bg-white'}`}
                            >
                              <td className="py-3 px-4 font-bold text-neutral-600 w-1/3">{label}</td>
                              <td className="py-3 px-4 font-semibold text-neutral-900">{val}</td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. Detailed Description & Agronomic Guide Tab */}
        {activeTab === 'description' && (
          <div className="flex flex-col gap-6 animate-in fade-in duration-200 max-w-4xl text-neutral-700 leading-relaxed text-xs sm:text-sm">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#081C15] mb-2">
                About this Product
              </h3>
              <p className="text-neutral-700 leading-relaxed">
                {product.description}
              </p>
            </div>

            <div className="p-4 rounded-[16px] bg-[#F8FAF8] border border-neutral-200/80">
              <h4 className="text-sm font-bold text-[#1B4332] mb-2 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#40916C]" />
                Recommended Operating Guidelines
              </h4>
              <ul className="space-y-2 text-xs sm:text-[13px] text-neutral-600">
                <li>• Inspect product and verification seals upon delivery prior to signing the gate delivery receipt.</li>
                <li>• Follow OEM recommended maintenance schedules or agronomic dosage recommendations printed on the packaging.</li>
                <li>• For subsidy and billing support, keep the GST invoice safely stored with your regional Kisan Aadhaar documentation.</li>
              </ul>
            </div>
          </div>
        )}

        {/* 3. Verified Customer Reviews Tab */}
        {activeTab === 'reviews' && (
          <div className="flex flex-col gap-8 animate-in fade-in duration-200">
            {actionNotice && (
              <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center justify-between gap-3">
                <span>{actionNotice}</span>
                {!isLoggedIn && (
                  <Link to="/login" className="underline font-bold text-[#1B4332]">
                    Sign In
                  </Link>
                )}
              </div>
            )}

            {/* Rating Summary Header */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center p-5 rounded-[20px] bg-neutral-50 border border-neutral-200/80">
              <div className="md:col-span-4 flex flex-col items-center justify-center text-center border-b md:border-b-0 md:border-r border-neutral-200 pb-4 md:pb-0 md:pr-6">
                <span className="text-4xl sm:text-5xl font-black text-[#081C15]">
                  {totalReviews > 0 ? avgRating.toFixed(1) : '0.0'}
                </span>
                <div className="flex items-center gap-1 my-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(avgRating)
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-neutral-200 text-neutral-300'
                      } stroke-none`}
                    />
                  ))}
                </div>
                <span className="text-xs font-semibold text-neutral-500">
                  Based on {totalReviews} verified customer {totalReviews === 1 ? 'rating' : 'ratings'}
                </span>
              </div>

              {/* Rating Bars */}
              <div className="md:col-span-8 space-y-2 text-xs">
                {distribution.map(({ star, pct, count }) => (
                  <div key={star} className="flex items-center gap-3">
                    <span className="w-12 text-neutral-600 font-bold">{star} star</span>
                    <div className="flex-1 h-2.5 bg-neutral-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-14 text-neutral-500 font-semibold text-right">
                      {pct}% ({count})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* List of Verified Reviews */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm sm:text-base font-bold text-[#081C15]">
                  Customer Reviews ({totalReviews})
                </h4>
                <span className="text-xs text-neutral-500">
                  Only verified buyers with delivered orders can submit a review.
                </span>
              </div>

              {loadingReviews ? (
                <div className="p-8 text-center text-xs text-neutral-500">Loading verified reviews...</div>
              ) : reviews.length === 0 ? (
                <div className="p-8 rounded-[18px] bg-neutral-50 border border-neutral-200/80 text-center">
                  <p className="text-sm font-bold text-neutral-800">No customer reviews yet</p>
                  <p className="text-xs text-neutral-500 mt-1">
                    Customers who receive this product can rate and review it from their delivered order page.
                  </p>
                </div>
              ) : (
                reviews.map((rev) => {
                  const isLiked = Boolean(rev.likedByMe);
                  const likeCount = rev.likesCount || 0;
                  const canEdit = Boolean(rev.isOwner);
                  const canDelete = Boolean(rev.isOwner || isAdmin);
                  const authorLabel = rev.authorName || 'Verified Buyer';
                  const dateLabel = rev.createdAt
                    ? new Date(rev.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                    : '';

                  return (
                    <article
                      key={rev.id}
                      className="p-4 sm:p-5 rounded-[18px] bg-white border border-neutral-200/90 shadow-2xs flex flex-col gap-3"
                    >
                      {/* Reviewer Header */}
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-[#1B4332] text-white font-bold flex items-center justify-center text-xs uppercase">
                            {authorLabel.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs sm:text-sm font-bold text-neutral-900">{authorLabel}</span>
                              {rev.verified && (
                                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                  Verified Buyer
                                </span>
                              )}
                            </div>
                            {dateLabel && (
                              <div className="flex items-center gap-1 text-[11px] text-neutral-400 font-medium mt-0.5">
                                <Calendar className="w-3 h-3" />
                                <span>{dateLabel}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {(canEdit || canDelete) && (
                          <div className="flex items-center gap-1.5">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditError('');
                                  setEditTarget(rev);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-700 cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteReview(rev.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Star Rating & Title */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'fill-neutral-200 text-neutral-300'
                              } stroke-none`}
                            />
                          ))}
                        </div>
                        {rev.title && (
                          <h5 className="text-xs sm:text-sm font-bold text-neutral-900">
                            {rev.title}
                          </h5>
                        )}
                      </div>

                      {/* Review Text */}
                      <p className="text-xs sm:text-[13px] text-neutral-700 leading-relaxed">
                        {rev.comment}
                      </p>

                      {/* Like & Reply Actions */}
                      <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-neutral-100 text-xs">
                        <button
                          type="button"
                          onClick={() => handleLikeClick(rev.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[8px] border transition-colors cursor-pointer text-xs font-semibold ${
                            isLiked
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                              : 'bg-neutral-50 border-neutral-200 hover:bg-neutral-100 text-neutral-600'
                          }`}
                        >
                          {isLiked ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
                              <span>Liked ({likeCount})</span>
                            </>
                          ) : (
                            <>
                              <ThumbsUp className="w-3.5 h-3.5" />
                              <span>Like ({likeCount})</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (!isLoggedIn) {
                              showNotice('Please sign in to reply to reviews.');
                              return;
                            }
                            setOpenReplyId((prev) => (prev === rev.id ? null : rev.id));
                            setReplyText('');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[8px] border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 text-xs font-semibold cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Reply ({rev.replies?.length || 0})</span>
                        </button>
                      </div>

                      {/* Inline Reply Input */}
                      {openReplyId === rev.id && (
                        <form onSubmit={(e) => handleSubmitReply(e, rev.id)} className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Write a helpful reply..."
                            maxLength={1000}
                            className="flex-1 px-3 py-2 text-xs border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332]"
                          />
                          <button
                            type="submit"
                            disabled={postingReplyId === rev.id || !replyText.trim()}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#1B4332] hover:bg-[#081C15] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Post</span>
                          </button>
                        </form>
                      )}

                      {/* Existing Replies Thread */}
                      {rev.replies && rev.replies.length > 0 && (
                        <div className="mt-1 pl-4 border-l-2 border-neutral-200 space-y-2.5">
                          {rev.replies.map((rep) => (
                            <div key={rep.id} className="bg-neutral-50/90 rounded-xl p-3 text-xs">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <div className="flex items-center gap-1.5 font-bold text-neutral-800">
                                  <CornerDownRight className="w-3.5 h-3.5 text-neutral-400" />
                                  <span>{rep.authorName}</span>
                                  {rep.authorRole === 'DEALER' && (
                                    <span className="px-1.5 py-0.5 text-[10px] rounded bg-[#E9F3ED] text-[#1B4332] font-bold">
                                      Dealer
                                    </span>
                                  )}
                                  {rep.authorRole === 'SUPER_ADMIN' && (
                                    <span className="px-1.5 py-0.5 text-[10px] rounded bg-amber-100 text-amber-800 font-bold">
                                      Admin
                                    </span>
                                  )}
                                </div>
                                {rep.createdAt && (
                                  <span className="text-[10px] text-neutral-400">
                                    {new Date(rep.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                  </span>
                                )}
                              </div>
                              <p className="text-neutral-700 leading-relaxed">{rep.comment}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {editTarget && (
        <OrderReviewModal
          isOpen={Boolean(editTarget)}
          item={{ id: product.id, name: product.name }}
          existingReview={editTarget}
          isSubmitting={isSavingEdit}
          error={editError}
          onClose={() => setEditTarget(null)}
          onSubmit={handleEditSubmit}
          onDelete={handleDeleteReview}
        />
      )}
    </section>
  );
}

