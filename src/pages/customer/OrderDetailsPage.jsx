import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Package, 
  MapPin, 
  CreditCard, 
  Clock, 
  CheckCircle2, 
  Truck, 
  XCircle, 
  RotateCcw, 
  FileText, 
  HelpCircle, 
  ShieldCheck,
  Calendar,
  AlertCircle,
  Star,
  Pencil,
  Trash2,
  ThumbsUp,
  MessageSquare
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { getStoredCustomer } from '../../utils/auth';
import { useCart } from '../../hooks/useCart';
import { 
  getOrderById, 
  fetchCustomerOrderById,
  syncCustomerOrders,
  cancelOrder, 
  requestOrderItemReturn,
  formatCurrency, 
  formatOrderDate 
} from '../../services/orderService';
import { reviewsApi } from '../../services/apiClient';
import OrderReturnModal, { DeliveredItemReturnAction } from '../../components/customer/OrderReturnModal';
import OrderReviewModal from '../../components/customer/OrderReviewModal';

export default function OrderDetailsPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const customer = getStoredCustomer();
  const { addToCart } = useCart();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Ordered by mistake / duplicate order');
  const [customCancelReason, setCustomCancelReason] = useState('');
  const [returnTarget, setReturnTarget] = useState(null);
  const [isReturning, setIsReturning] = useState(false);
  const [returnError, setReturnError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [orderReviews, setOrderReviews] = useState([]);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    let isMounted = true;
    let isFetching = false;

    const fetchOrderData = async () => {
      if (!orderId || isFetching) return;
      isFetching = true;
      try {
        const fresh = await fetchCustomerOrderById(orderId, customer?.id);
        if (isMounted && fresh) {
          setOrder(fresh);
        }
      } catch (err) {
        console.warn('Order direct sync warning:', err);
      } finally {
        isFetching = false;
        if (isMounted) setLoading(false);
      }
    };

    if (customer?.id) {
      const found = getOrderById(customer.id, orderId);
      if (found && isMounted) {
        setOrder(found);
        setLoading(false);
      }
    }
    fetchOrderData();

    const handleUpdate = () => {
      fetchOrderData();
    };

    window.addEventListener('grove_orders_updated', handleUpdate);
    
    // BroadcastChannel for instant cross-tab live sync
    let channel = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel('grove_orders_sync');
        channel.onmessage = () => {
          fetchOrderData();
        };
      }
    } catch {}

    const handleVisibility = () => {
      if (!document.hidden) {
        fetchOrderData();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Periodic live polling every 25 seconds for real-time delivery status progression
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchOrderData();
      }
    }, 25000);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener('grove_orders_updated', handleUpdate);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (channel) {
        try {
          channel.close();
        } catch {}
      }
    };
  }, [customer?.id, orderId]);

  useEffect(() => {
    if (!order?.orderId || String(order.status || '').toLowerCase() !== 'delivered') return;
    let mounted = true;
    reviewsApi.getByOrder(order.orderId)
      .then((list) => {
        if (mounted && Array.isArray(list)) setOrderReviews(list);
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, [order?.orderId, order?.status]);

  const handleSaveReview = async ({ reviewId, productId, rating, title, comment }) => {
    if (!order?.orderId) return;
    setIsSubmittingReview(true);
    setReviewError('');
    try {
      if (reviewId) {
        const updated = await reviewsApi.update(reviewId, { rating, title, comment });
        setOrderReviews((prev) => prev.map((r) => (r.id === reviewId ? updated : r)));
        setFeedback('Your review has been updated.');
      } else {
        const created = await reviewsApi.create({
          orderNumber: order.orderId,
          productId,
          rating,
          title,
          comment
        });
        setOrderReviews((prev) => [created, ...prev]);
        setFeedback('Thank you! Your review has been published.');
      }
      setReviewTarget(null);
      setTimeout(() => setFeedback(''), 3000);
    } catch (err) {
      setReviewError(err.message || 'Unable to save review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    setIsSubmittingReview(true);
    setReviewError('');
    try {
      await reviewsApi.remove(reviewId);
      setOrderReviews((prev) => prev.filter((r) => r.id !== reviewId));
      setReviewTarget(null);
      setFeedback('Your review has been deleted.');
      setTimeout(() => setFeedback(''), 3000);
    } catch (err) {
      setReviewError(err.message || 'Unable to delete review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleBuyAgain = (item) => {
    addToCart(item, item.quantity || 1);
    setFeedback(`"${item.name}" added to your cart.`);
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleReorderAll = () => {
    if (!order?.items) return;
    order.items.forEach((item) => {
      addToCart(item, item.quantity || 1);
    });
    navigate('/cart');
  };

  const handleConfirmCancel = () => {
    if (!order || !customer?.id) return;
    const finalReason = cancelReason === 'Other' ? customCancelReason.trim() : cancelReason;
    if (!finalReason) {
      alert('Please enter a reason for cancellation.');
      return;
    }
    try {
      const res = cancelOrder(customer.id, order.orderId, finalReason);
      if (res.success) {
        setCancelModalOpen(false);
        setCustomCancelReason('');
        loadOrder();
        setFeedback('Your order has been cancelled successfully.');
        setTimeout(() => setFeedback(''), 4000);
      }
    } catch (err) {
      alert(err.message || 'Failed to cancel order.');
    }
  };

  const handleConfirmReturn = async ({ orderId: targetOrderId, productId, requestedAction, reason, comments }) => {
    if (!customer?.id) return;
    setIsReturning(true);
    setReturnError('');
    try {
      await requestOrderItemReturn(customer.id, targetOrderId, { productId, requestedAction, reason, comments });
      setReturnTarget(null);
      loadOrder();
      setFeedback('Return request submitted successfully.');
      setTimeout(() => setFeedback(''), 4000);
      fetchCustomerOrderById(id, customer.id).then((fresh) => {
        if (fresh) setOrder(fresh);
      }).catch(() => {});
    } catch (err) {
      setReturnError(err.message || 'Failed to submit return request.');
    } finally {
      setIsReturning(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3FCF3]/40 flex flex-col">
        <div className="border-b border-neutral-200/70 bg-white/80 backdrop-blur-xs sticky top-0 z-30">
          <Navbar darkText={true} />
        </div>
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="w-8 h-8 border-4 border-[#1B4332] border-t-transparent rounded-full animate-spin" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#F3FCF3]/40 flex flex-col">
        <div className="border-b border-neutral-200/70 bg-white/80 backdrop-blur-xs sticky top-0 z-30">
          <Navbar darkText={true} />
        </div>
        <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-16 text-center">
          <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Order Not Found</h2>
            <p className="text-sm text-gray-500 mb-6">
              The requested order <strong>{orderId}</strong> was not found in your account records.
            </p>
            <Link
              to="/account/orders"
              className="px-5 py-2.5 rounded-xl bg-[#012D1D] text-white text-xs font-bold hover:bg-[#1B4332]"
            >
              Back to My Orders
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const statusStr = String(order.status || '');
  const isDelivered = statusStr.toLowerCase() === 'delivered';
  const returnLifecycleStatuses = ['Return Requested', 'Return Approved', 'Return Rejected', 'Return Completed'];
  const isReturnLifecycle = returnLifecycleStatuses.includes(statusStr);
  const isReturnRejected = statusStr === 'Return Rejected';
  const canCancel = !isDelivered && !isReturnLifecycle && statusStr !== 'Cancelled';

  // Standard pipeline steps vs Return lifecycle steps
  const standardSteps = ['Order Placed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
  const returnSteps = isReturnRejected
    ? ['Delivered', 'Return Requested', 'Return Rejected']
    : ['Delivered', 'Return Requested', 'Return Accepted', 'Return Completed'];

  const getStepIndex = (val) => {
    if (!val || val === 'Cancelled') return -1;
    const s = String(val).toLowerCase();
    if (s === 'delivered') return 4;
    if (s === 'out for delivery') return 3;
    if (s === 'shipped' || s === 'dispatched' || s === 'in transit') return 2;
    if (s === 'processing' || s === 'packed' || s === 'confirmed') return 1;
    if (s === 'placed' || s === 'order placed') return 0;
    return 0;
  };

  const getReturnStepIndex = (val) => {
    if (val === 'Return Completed') return 3;
    if (val === 'Return Approved' || val === 'Return Rejected') return 2;
    if (val === 'Return Requested') return 1;
    return 0;
  };

  const activeSteps = isReturnLifecycle ? returnSteps : standardSteps;
  const currentStepIndex = isReturnLifecycle ? getReturnStepIndex(statusStr) : getStepIndex(statusStr);
  const trackInsetPct = isReturnLifecycle ? (isReturnRejected ? 16.6 : 12.5) : 10;
  const maxTrackWidthPct = 100 - trackInsetPct * 2;
  const progressWidthPct = activeSteps.length > 1
    ? Math.min(maxTrackWidthPct, Math.max(0, (currentStepIndex / (activeSteps.length - 1)) * maxTrackWidthPct))
    : 0;

  return (
    <div className="min-h-screen bg-[#F3FCF3]/40 flex flex-col">
      <div className="border-b border-neutral-200/70 bg-white/80 backdrop-blur-xs sticky top-0 z-30">
        <Navbar darkText={true} />
      </div>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Feedback Alert */}
        {feedback && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center justify-between shadow-sm animate-fadeIn">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <span>{feedback}</span>
            </div>
            <Link to="/cart" className="text-xs font-bold text-[#1B4332] underline">
              Go to Cart →
            </Link>
          </div>
        )}

        {/* Top Navigation Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-gray-200 gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/account/orders"
              className="p-2 rounded-xl bg-white border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
              title="Back to Orders"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-gray-900">
                  Order #{order.orderId}
                </h1>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  order.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' :
                  order.status === 'Cancelled' ? 'bg-rose-100 text-rose-800' :
                  order.status === 'Shipped' ? 'bg-blue-100 text-blue-800' :
                  'bg-amber-100 text-amber-800'
                }`}>
                  {order.status}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Placed on {formatOrderDate(order.createdAt, true)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            {isDelivered && (
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <FileText className="w-4 h-4 text-gray-500" />
                <span>Print Invoice</span>
              </button>
            )}

            {canCancel && (
              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                className="px-4 py-2 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold rounded-xl transition-colors"
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>

        {/* Status Tracker & Timeline Banner */}
        <div className="my-8 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-gray-100 gap-3">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                {isReturnLifecycle ? 'Return Tracker' : 'Delivery Tracker'}
              </h2>
              <p className="text-base font-extrabold text-gray-900 mt-1">
                {statusStr === 'Return Completed' ? (
                  <span className="text-emerald-700">Return &amp; Refund Completed</span>
                ) : statusStr === 'Return Approved' ? (
                  <span className="text-emerald-700">Return Accepted — Processing Pickup / Refund</span>
                ) : statusStr === 'Return Rejected' ? (
                  <span className="text-rose-600">Return Request Rejected</span>
                ) : statusStr === 'Return Requested' ? (
                  <span className="text-amber-700">Return Requested — Awaiting Dealer Review</span>
                ) : statusStr === 'Delivered' ? (
                  <span className="text-emerald-700">Delivered on {formatOrderDate(order.deliveredAt || order.estimatedDelivery)}</span>
                ) : statusStr === 'Cancelled' ? (
                  <span className="text-rose-600">Order Cancelled</span>
                ) : (
                  <span>Expected Delivery: {formatOrderDate(order.estimatedDelivery)}</span>
                )}
              </p>
            </div>

            {order.trackingNumber && order.status !== 'Cancelled' && (
              <div className="text-left sm:text-right">
                <span className="text-xs text-gray-400 block font-medium">Logistics Partner / AWB</span>
                <span className="font-mono text-xs font-bold text-[#1B4332] bg-[#E9F3ED] px-2 py-0.5 rounded">
                  {order.trackingNumber}
                </span>
              </div>
            )}
          </div>

          {/* Stepper Pipeline (if not cancelled) */}
          {order.status !== 'Cancelled' ? (
            <div className="pt-6">
              {/* Flipkart-style Vertical Stepper for Mobile (< sm) */}
              <div className="sm:hidden flex flex-col">
                {activeSteps.map((stepName, idx) => {
                  const isDone = idx < currentStepIndex;
                  const isCurrent = idx === currentStepIndex;
                  const isRejectedStep = isReturnRejected && isCurrent;
                  const isLast = idx === activeSteps.length - 1;
                  const isSegmentFilled = idx < currentStepIndex;

                  return (
                    <div key={`v-${stepName}`} className="relative flex items-start gap-4 pb-6 last:pb-0">
                      {!isLast && (
                        <div
                          className={`absolute left-[19px] top-10 bottom-0 w-0.5 transition-colors duration-500 ${
                            isSegmentFilled
                              ? (isReturnRejected && idx + 1 === currentStepIndex ? 'bg-rose-500' : 'bg-[#1B4332]')
                              : 'bg-gray-200'
                          }`}
                        />
                      )}

                      <div className="relative shrink-0 z-10">
                        {isCurrent && (
                          <span className={`absolute -inset-1 rounded-full opacity-75 animate-ping ${
                            isRejectedStep ? 'bg-rose-400' : 'bg-emerald-400'
                          }`} />
                        )}
                        <div className={`relative w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                          isRejectedStep
                            ? 'bg-rose-600 text-white ring-4 ring-rose-200 shadow-md'
                            : isCurrent
                            ? 'bg-[#012D1D] text-white ring-4 ring-emerald-200 shadow-md'
                            : isDone
                            ? 'bg-[#1B4332] text-white ring-2 ring-[#E9F3ED] shadow-xs'
                            : 'bg-white text-gray-400 border border-gray-200 shadow-2xs'
                        }`}>
                          {isRejectedStep ? (
                            <XCircle className="w-5 h-5 text-white" />
                          ) : isCurrent ? (
                            isReturnLifecycle ? (
                              idx === 1 ? (
                                <RotateCcw className="w-4 h-4 text-emerald-300 animate-spin" style={{ animationDuration: '3s' }} />
                              ) : (
                                <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                              )
                            ) : idx === 4 ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                            ) : idx === 2 || idx === 3 ? (
                              <Truck className="w-4 h-4 text-emerald-300 animate-pulse" />
                            ) : idx === 1 ? (
                              <Clock className="w-4 h-4 text-emerald-300 animate-pulse" />
                            ) : (
                              <Package className="w-4 h-4 text-emerald-300" />
                            )
                          ) : isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-white" />
                          ) : (
                            <span className="text-gray-400 font-semibold">{idx + 1}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex-1 pt-1.5 flex items-center justify-between gap-2">
                        <div>
                          <p className={`text-sm font-bold leading-tight ${
                            isRejectedStep ? 'text-rose-700' : isCurrent ? 'text-[#012D1D]' : isDone ? 'text-gray-800' : 'text-gray-400'
                          }`}>
                            {stepName}
                          </p>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {isRejectedStep ? 'Rejected by dealer' : isCurrent ? 'Current stage' : isDone ? 'Completed' : 'Pending'}
                          </p>
                        </div>
                        {isCurrent && (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border flex items-center gap-1 shrink-0 ${
                            isRejectedStep
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-[#E9F3ED] text-[#1B4332] border-[#c4e3cf]'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                              isRejectedStep ? 'bg-rose-600' : 'bg-emerald-600'
                            }`} />
                            {isRejectedStep ? 'Rejected' : 'Active'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Horizontal Stepper for Tablet & Desktop (>= sm) */}
              <div className="hidden sm:block relative">
                {/* Horizontal Progress Track for sm and up screens */}
                <div
                  className="hidden sm:block absolute top-5 h-1 bg-gray-200 rounded-full"
                  style={{ left: `${trackInsetPct}%`, right: `${trackInsetPct}%` }}
                />
                <div
                  className={`hidden sm:block absolute top-5 h-1 rounded-full transition-all duration-700 ease-out shadow-xs ${
                    isReturnRejected
                      ? 'bg-gradient-to-r from-[#012D1D] via-amber-500 to-rose-600'
                      : 'bg-gradient-to-r from-[#012D1D] via-[#1B4332] to-[#52B788]'
                  }`}
                  style={{ left: `${trackInsetPct}%`, width: `${progressWidthPct}%` }}
                />

                <div className={`grid grid-cols-2 ${
                  isReturnLifecycle ? (isReturnRejected ? 'sm:grid-cols-3' : 'sm:grid-cols-4') : 'sm:grid-cols-5'
                } gap-y-6 sm:gap-y-0 gap-x-2 relative z-10`}>
                  {activeSteps.map((stepName, idx) => {
                    const isDone = idx < currentStepIndex;
                    const isCurrent = idx === currentStepIndex;
                    const isRejectedStep = isReturnRejected && isCurrent;

                    return (
                      <div key={stepName} className="flex flex-col items-center text-center">
                        <div className="relative mb-2">
                          {isCurrent && (
                            <span className={`absolute -inset-1 rounded-full opacity-75 animate-ping ${
                              isRejectedStep ? 'bg-rose-400' : 'bg-emerald-400'
                            }`} />
                          )}
                          <div className={`relative w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                            isRejectedStep
                              ? 'bg-rose-600 text-white ring-4 ring-rose-200 shadow-md scale-105'
                              : isCurrent
                              ? 'bg-[#012D1D] text-white ring-4 ring-emerald-200 shadow-md scale-105'
                              : isDone
                              ? 'bg-[#1B4332] text-white ring-2 ring-[#E9F3ED] shadow-xs'
                              : 'bg-white text-gray-400 border border-gray-200 shadow-2xs'
                          }`}>
                            {isRejectedStep ? (
                              <XCircle className="w-5 h-5 text-white" />
                            ) : isCurrent ? (
                              isReturnLifecycle ? (
                                idx === 1 ? (
                                  <RotateCcw className="w-4 h-4 text-emerald-300 animate-spin" style={{ animationDuration: '3s' }} />
                                ) : (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                                )
                              ) : idx === 4 ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                              ) : idx === 2 || idx === 3 ? (
                                <Truck className="w-4 h-4 text-emerald-300 animate-pulse" />
                              ) : idx === 1 ? (
                                <Clock className="w-4 h-4 text-emerald-300 animate-pulse" />
                              ) : (
                                <Package className="w-4 h-4 text-emerald-300" />
                              )
                            ) : isDone ? (
                              <CheckCircle2 className="w-4 h-4 text-white" />
                            ) : (
                              <span className="text-gray-400 font-semibold">{idx + 1}</span>
                            )}
                          </div>
                        </div>

                        <span className={`text-xs font-bold ${
                          isRejectedStep ? 'text-rose-700' : isCurrent ? 'text-[#012D1D]' : isDone ? 'text-gray-800' : 'text-gray-400'
                        }`}>
                          {stepName}
                        </span>

                        {isCurrent && (
                          <span className={`mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border flex items-center gap-1 shadow-2xs ${
                            isRejectedStep
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-[#E9F3ED] text-[#1B4332] border-[#c4e3cf]'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                              isRejectedStep ? 'bg-rose-600' : 'bg-emerald-600'
                            }`} />
                            {isRejectedStep ? 'Rejected' : 'Active'}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="pt-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-3">
              <XCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
              <div>
                <p className="font-bold">Order was cancelled on {formatOrderDate(order.cancelledAt, true)}</p>
                <p className="text-red-700 mt-0.5">Reason: {order.cancelReason || 'Cancelled by customer.'}</p>
              </div>
            </div>
          )}

          {/* Activity Logs Timeline */}
          {order.timeline && order.timeline.length > 0 && (
            <div className="mt-8 pt-6 border-t border-gray-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-4">
                Shipment Activity History
              </h3>
              <div className="space-y-4">
                {order.timeline.map((event, i) => (
                  <div key={i} className="flex items-start gap-3 text-xs">
                    <div className="w-2 h-2 rounded-full bg-[#1B4332] mt-1.5 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">{event.title || event.status}</span>
                        <span className="text-[11px] text-gray-400">• {formatOrderDate(event.timestamp, true)}</span>
                      </div>
                      {event.note && (
                        <p className="text-gray-500 mt-0.5 leading-relaxed">{event.note}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Content Layout: Items & Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Items Section */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Ordered Items ({order.items?.length || 0})
                </h3>
                {isDelivered && (
                  <button
                    type="button"
                    onClick={handleReorderAll}
                    className="text-xs font-bold text-[#1B4332] hover:text-[#012D1D] flex items-center gap-1.5 hover:underline"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reorder All Items</span>
                  </button>
                )}
              </div>

              <div className="divide-y divide-gray-100">
                {order.items?.map((item) => {
                  const cat = (item.category || '').toLowerCase();
                  const idStr = String(item.id || '').toLowerCase();
                  const detailPath = cat.includes('elect') || idStr.startsWith('el-')
                    ? `/electronics/product/${item.id}`
                    : cat.includes('auto') || idStr.startsWith('au-')
                    ? `/automotive/product/${item.id}`
                    : `/agriculture/product/${item.id}`;

                  return (
                    <div key={item.id} className="py-5 first:pt-4 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-20 h-20 rounded-xl bg-gray-50 border border-gray-100 p-2 flex items-center justify-center flex-shrink-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            onError={(e) => { e.target.src = '/images/prod-tractor.png'; }}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-[#1B4332] uppercase tracking-wider">
                            {item.category}
                          </span>
                          <Link
                            to={detailPath}
                            className="block font-bold text-sm text-gray-900 hover:text-[#1B4332] transition-colors mt-0.5 line-clamp-2"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-gray-500 mt-1">
                            Sold by: <span className="font-medium text-gray-700">{item.dealerName}</span>
                          </p>
                          <p className="text-xs text-gray-600 mt-1 font-semibold">
                            Qty: {item.quantity} × {formatCurrency(item.price)}
                          </p>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 border-t sm:border-t-0 pt-3 sm:pt-0">
                        <div className="text-sm font-bold text-gray-900">
                          {formatCurrency(item.subtotal || item.price * item.quantity)}
                        </div>

                        {isDelivered && (
                          <div className="flex flex-wrap items-center gap-2 justify-end">
                            <DeliveredItemReturnAction
                              item={item}
                              deliveredAt={order.deliveredAt}
                              onOpenReturn={(selectedItem) => {
                                setReturnError('');
                                setReturnTarget({ orderId: order.orderId, item: selectedItem });
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleBuyAgain(item)}
                              className="px-3 py-1.5 rounded-lg bg-[#E9F3ED] hover:bg-[#d8ecdf] text-[#012D1D] text-xs font-bold transition-colors flex items-center gap-1 border border-[#c4e3cf]"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Buy Again</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Separate Review Management Card (Delivered Orders) */}
            {isDelivered && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                      Ratings &amp; Reviews ({orderReviews.length}/{order.items?.length || 0} Reviewed)
                    </h3>
                  </div>
                </div>

                <div className="divide-y divide-gray-100">
                  {order.items?.map((item) => {
                    const itemProdId = String(item.productId || item.product || item.id || '');
                    const existingReview = orderReviews.find((r) => String(r.productId) === itemProdId);

                    return (
                      <div key={`rev-card-${item.id}`} className="py-4 first:pt-4 last:pb-0 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={item.image}
                              alt={item.name}
                              onError={(e) => { e.target.src = '/images/prod-tractor.png'; }}
                              className="w-12 h-12 rounded-xl object-contain bg-gray-50 border border-gray-100 p-1 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-gray-900 truncate">{item.name}</p>
                              <p className="text-xs text-gray-500">Sold by {item.dealerName}</p>
                            </div>
                          </div>

                          {existingReview ? (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewError('');
                                  setReviewTarget({ item, existingReview });
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                disabled={isSubmittingReview}
                                onClick={() => handleDeleteReview(existingReview.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewError('');
                                setReviewTarget({ item, existingReview: null });
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1B4332] hover:bg-[#012D1D] text-white text-xs font-bold cursor-pointer shrink-0 w-fit"
                            >
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              <span>Rate &amp; Review</span>
                            </button>
                          )}
                        </div>

                        {existingReview ? (
                          <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1">
                                {[...Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`w-3.5 h-3.5 ${
                                      i < existingReview.rating
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'fill-gray-200 text-gray-300'
                                    }`}
                                  />
                                ))}
                                <span className="ml-1.5 text-xs font-bold text-gray-800">
                                  {existingReview.rating} / 5
                                </span>
                              </div>
                              <div className="flex items-center gap-3 text-[11px] text-gray-500">
                                <span className="inline-flex items-center gap-1">
                                  <ThumbsUp className="w-3 h-3" /> {existingReview.likesCount || 0}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="w-3 h-3" /> {existingReview.replies?.length || 0}
                                </span>
                              </div>
                            </div>
                            <p className="text-xs text-gray-700 leading-relaxed">{existingReview.comment}</p>
                          </div>
                        ) : (
                          <p className="text-xs text-gray-500">
                            Share your star rating and feedback for this delivered item.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Address, Payment & Total Breakdown */}
          <div className="lg:col-span-4 space-y-6">

            {/* Delivery Address Card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
                <MapPin className="w-4 h-4 text-[#1B4332]" />
                <span>Shipping Address</span>
              </div>
              <div className="text-xs space-y-1 text-gray-600">
                <p className="font-bold text-sm text-gray-900">{order.shippingAddress?.name}</p>
                <p>{order.shippingAddress?.house}, {order.shippingAddress?.street}</p>
                {order.shippingAddress?.landmark && <p>Landmark: {order.shippingAddress.landmark}</p>}
                <p>{order.shippingAddress?.city}, {order.shippingAddress?.state} – <span className="font-semibold text-gray-900">{order.shippingAddress?.pincode}</span></p>
                <p className="pt-2 text-gray-500">
                  Contact: <span className="font-semibold text-gray-800">+91 {order.shippingAddress?.mobile}</span>
                </p>
              </div>
            </div>

            {/* Payment Summary Card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-500">
                <CreditCard className="w-4 h-4 text-[#1B4332]" />
                <span>Payment & Cost Breakdown</span>
              </div>

              <div className="text-xs space-y-2 text-gray-600 pb-3 border-b border-gray-100">
                <div className="flex justify-between">
                  <span>Method</span>
                  <span className="font-semibold text-gray-800">{order.payment?.methodLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Status</span>
                  <span className={`font-semibold ${order.payment?.status.includes('Completed') ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {order.payment?.status}
                  </span>
                </div>
                {order.payment?.transactionId && (
                  <div className="flex justify-between font-mono text-[11px]">
                    <span>Reference ID</span>
                    <span className="text-gray-500">{order.payment.transactionId}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Items Subtotal</span>
                  <span>{formatCurrency(order.pricing?.itemsTotal)}</span>
                </div>

                {order.pricing?.discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Discount</span>
                    <span>− {formatCurrency(order.pricing.discount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-gray-600">
                  <span>Delivery Charges</span>
                  <span>
                    {order.pricing?.deliveryFee === 0 ? (
                      <span className="text-emerald-600 font-bold">FREE</span>
                    ) : (
                      formatCurrency(order.pricing?.deliveryFee)
                    )}
                  </span>
                </div>

                <div className="pt-3 border-t border-gray-200 flex justify-between items-baseline font-bold text-sm text-gray-900">
                  <span>Total Amount</span>
                  <span className="text-lg text-[#012D1D]">{formatCurrency(order.pricing?.total)}</span>
                </div>
              </div>
            </div>

            {/* Assistance Card */}
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-600 flex items-start gap-3">
              <HelpCircle className="w-4 h-4 text-[#1B4332] flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-gray-800 block">Need assistance with this order?</span>
                <span className="text-gray-500">Contact GROVE support at support@grove.in or visit our Help Center.</span>
              </div>
            </div>

          </div>

        </div>

      </main>

      <Footer />

      {/* Cancel Order Modal */}
      {cancelModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Cancel Order #{order.orderId}?</h3>
                <p className="text-xs text-gray-500">Are you sure you want to stop this order dispatch?</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                Reason for cancellation
              </label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full p-2.5 text-xs rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
              >
                <option value="Ordered by mistake / duplicate order">Ordered by mistake / duplicate order</option>
                <option value="Found a better price elsewhere">Found a better price elsewhere</option>
                <option value="Incorrect shipping address selected">Incorrect shipping address selected</option>
                <option value="Delivery time is too long">Delivery time is too long</option>
                <option value="Change in requirement">Change in requirement</option>
                <option value="Other">Other</option>
              </select>
              {cancelReason === 'Other' && (
                <textarea
                  rows={2}
                  value={customCancelReason}
                  onChange={(e) => setCustomCancelReason(e.target.value)}
                  placeholder="Please specify your reason for cancelling..."
                  className="mt-2.5 w-full p-2.5 text-xs rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {returnTarget && (
        <OrderReturnModal
          target={returnTarget}
          onClose={() => setReturnTarget(null)}
          onSubmit={handleConfirmReturn}
          isSubmitting={isReturning}
          error={returnError}
        />
      )}

      {reviewTarget && (
        <OrderReviewModal
          isOpen={Boolean(reviewTarget)}
          item={reviewTarget.item}
          existingReview={reviewTarget.existingReview}
          isSubmitting={isSubmittingReview}
          error={reviewError}
          onClose={() => setReviewTarget(null)}
          onSubmit={handleSaveReview}
          onDelete={handleDeleteReview}
        />
      )}
    </div>
  );
}
