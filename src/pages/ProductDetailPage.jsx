import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productsApi } from '../services/apiClient.js';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductImageGallery from '../components/agriculture/details/ProductImageGallery';
import ProductInfoColumn from '../components/agriculture/details/ProductInfoColumn';
import ProductPurchasePanel from '../components/agriculture/details/ProductPurchasePanel';
import ProductSpecsAndReviewsTabs from '../components/agriculture/details/ProductSpecsAndReviewsTabs';
import ProductCard from '../components/ProductCard';
import { resolveBuiltInCategoryKey } from '../utils/categoryRouting';
import { useWishlist } from '../hooks/useWishlist';
import { useCart } from '../hooks/useCart';
import { isCustomerAuthenticated, setPendingAction } from '../utils/auth';
import { goBackOrFallback } from '../utils/navigation';
import { 
  ArrowLeft, 
  AlertCircle, 
  ShoppingBag, 
  Sparkles, 
  History, 
  CheckCircle2, 
  X 
} from 'lucide-react';

const RECENTLY_VIEWED_KEY = 'grove_recently_viewed_all';

export default function ProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();

  const { wishlist, toggleWishlist, isWishlisted } = useWishlist();
  const { addToCart, totalCartCount, lastAddedItem } = useCart();

  const [buyNowNotification, setBuyNowNotification] = useState(null);
  const [liveProduct, setLiveProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [catalogPool, setCatalogPool] = useState([]);
  const [selectedVariantLabel, setSelectedVariantLabel] = useState('');
  const reviewsRef = useRef(null);

  // Fetch live product from MongoDB by ID or Slug
  useEffect(() => {
    if (!productId) {
      setIsLoading(false);
      return;
    }
    let mounted = true;
    setIsLoading(true);
    setLiveProduct(null);

    productsApi.getByIdOrSlug(productId)
      .then((serverProd) => {
        if (!mounted || !serverProd) return;
        const normalized = {
          ...serverProd,
          id: serverProd.id || serverProd._id,
          categoryName: serverProd.categoryName || (typeof serverProd.category === 'object' ? serverProd.category?.name : serverProd.category) || 'General',
          originalPrice: serverProd.originalPrice || serverProd.mrp || serverProd.price,
          category: serverProd.subcategory || serverProd.categoryName || 'General',
          inStock: (serverProd.stock !== undefined ? serverProd.stock > 0 : true) && serverProd.inStock !== false,
          seller: serverProd.seller || { name: serverProd.dealer?.businessName || serverProd.dealerName || 'GROVE Authorized Dealer' },
          returnPolicy: serverProd.returnPolicy,
          images: serverProd.images?.length > 0 ? serverProd.images : [serverProd.image]
        };
        setLiveProduct(normalized);

        const targetCat = normalized.categoryName;
        const queryParams = targetCat && targetCat !== 'General'
          ? { category: targetCat, limit: 20 }
          : { limit: 40 };

        productsApi.getAll(queryParams)
          .then((res) => {
            if (!mounted) return;
            const prods = res?.products || (Array.isArray(res) ? res : []);
            setCatalogPool(prods.map((p) => ({
              ...p,
              id: p.id || p._id,
              categoryName: p.categoryName || (typeof p.category === 'object' ? p.category?.name : p.category) || 'General',
              originalPrice: p.originalPrice || p.mrp || p.price,
              category: p.subcategory || p.categoryName || 'General',
              inStock: (p.stock !== undefined ? p.stock > 0 : true) && p.inStock !== false,
              seller: p.seller || { name: p.dealer?.businessName || p.dealerName || 'GROVE Authorized Dealer' },
              images: p.images?.length > 0 ? p.images : [p.image]
            })));
          })
          .catch(() => {});
      })
      .catch((err) => {
        console.warn('Backend product detail fetch warning:', err.message);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [productId]);

  const product = liveProduct;

  // Determine category context
  const categoryContext = useMemo(() => {
    if (!product) {
      return {
        name: 'Marketplace',
        url: '/',
        hubName: 'Marketplace'
      };
    }

    const catSource = String(product.categoryName || product.category || '');
    const pid = String(product.id || '').toLowerCase();
    const catKey =
      resolveBuiltInCategoryKey(catSource) ||
      (pid.startsWith('el-')
        ? 'electronics'
        : pid.startsWith('au-')
        ? 'automotive'
        : pid.startsWith('gr-')
        ? 'groceries'
        : 'agriculture');

    if (catKey === 'electronics') {
      return {
        name: 'Electronics & Gadgets',
        url: '/electronics',
        hubName: 'Electronics Hub'
      };
    }
    if (catKey === 'automotive') {
      return {
        name: 'Automotive & Spare Parts',
        url: '/automotive',
        hubName: 'Automotive Hub'
      };
    }
    if (catKey === 'groceries') {
      return {
        name: 'Groceries',
        url: '/groceries',
        hubName: 'Groceries Market'
      };
    }
    return {
      name: 'Agriculture & Farming',
      url: '/agriculture',
      hubName: 'Agriculture Catalogue'
    };
  }, [product]);

  // 2. Track Recently Viewed in localStorage
  useEffect(() => {
    if (!product) return;

    try {
      const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
      let list = stored ? JSON.parse(stored) : [];
      list = [product.id, ...list.filter((id) => id !== product.id)].slice(0, 10);
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(list));
    } catch {
      // Ignore localStorage errors
    }
  }, [product]);

  // 3. Scroll to top on navigation & update page title
  useEffect(() => {
    window.scrollTo(0, 0);
    if (product) {
      document.title = `${product.name} | GROVE ${categoryContext.name}`;
    } else {
      document.title = 'Product Not Found | GROVE Marketplace';
    }
  }, [product, categoryContext]);

  // 4. Related Products (Strictly same category, excluding current product)
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const pid = String(product.id || '').toLowerCase();
    const targetKey = resolveBuiltInCategoryKey(product.categoryName || product.category || '');
    const targetName = String(product.categoryName || '').toLowerCase();

    const matches = catalogPool.filter((p) => {
      if (String(p.id).toLowerCase() === pid) return false;
      const pKey = resolveBuiltInCategoryKey(p.categoryName || p.category || '');
      const pName = String(p.categoryName || '').toLowerCase();
      if (targetKey && pKey) return pKey === targetKey;
      if (targetName && pName) return pName === targetName;
      return false;
    });

    return matches.slice(0, 4);
  }, [product, catalogPool]);

  // 5. Recently Viewed Products (excluding current product)
  const recentlyViewedProducts = useMemo(() => {
    if (!product) return [];
    try {
      const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
      const list = stored ? JSON.parse(stored) : [];
      return list
        .filter((id) => String(id).toLowerCase() !== String(product.id).toLowerCase())
        .map((id) => catalogPool.find((p) => String(p.id).toLowerCase() === String(id).toLowerCase()))
        .filter(Boolean)
        .slice(0, 4);
    } catch {
      return [];
    }
  }, [product, catalogPool]);

  const activeProduct = useMemo(() => {
    if (!product) return null;
    const variants = Array.isArray(product.variants) ? product.variants : [];
    if (variants.length === 0) return product;
    const matched =
      (selectedVariantLabel && variants.find((v) => v.label === selectedVariantLabel)) ||
      variants.find((v) => v.isDefault) ||
      variants[0];
    const vPrice = Number(matched.price ?? product.price);
    const vMrp = Number(matched.mrp ?? product.mrp ?? vPrice);
    const vStock = Number(matched.stock ?? product.stock ?? 0);
    return {
      ...product,
      variantLabel: matched.label,
      price: vPrice,
      originalPrice: vMrp,
      savings: vMrp > vPrice ? vMrp - vPrice : 0,
      discount: vMrp > vPrice ? `${Math.round(((vMrp - vPrice) / vMrp) * 100)}% OFF` : product.discount,
      stock: vStock,
      stockStatus: vStock <= 0 ? 'Out of Stock' : vStock <= 10 ? 'Limited Stock' : 'In Stock',
      inStock: vStock > 0
    };
  }, [product, selectedVariantLabel]);

  // Handler for Back navigation with fallback to category catalogue
  const handleBack = () => {
    goBackOrFallback(navigate, categoryContext.url);
  };

  // Handler for jumping to reviews tab
  const handleJumpToReviews = () => {
    if (reviewsRef.current) {
      reviewsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Handler for Buy Now (fast-track checkout without adding to cart)
  const handleBuyNow = (prod, quantity) => {
    if (prod?.isAcceptingOrders === false || Number(prod?.stock) <= 0 || prod?.stockStatus === 'Out of Stock' || prod?.status === 'Draft' || prod?.inStock === false) return;
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    if (!isCustomerAuthenticated()) {
      setPendingAction({
        type: 'buy_now',
        product: prod,
        productId: prod.id,
        quantity: qty,
        returnUrl: '/checkout?mode=buynow'
      });
      navigate('/login', {
        state: {
          message: 'Please log in to continue.',
          from: '/checkout?mode=buynow'
        }
      });
      return;
    }

    sessionStorage.setItem('grove_buynow_item', JSON.stringify({
      product: prod,
      quantity: qty,
      productUrl: window.location.pathname
    }));
    navigate('/checkout?mode=buynow');
  };

  // Loading state while fetching product details
  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#F8FAF5] text-neutral-900 flex flex-col justify-between">
        <div>
          <div className="border-b border-neutral-200 bg-white/70 backdrop-blur-xs">
            <Navbar darkText={true} />
          </div>

          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 lg:px-16 py-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 animate-pulse">
              <div className="lg:col-span-6">
                <div className="aspect-square w-full rounded-[24px] bg-white border border-neutral-200/80" />
              </div>
              <div className="lg:col-span-6 space-y-4 pt-2">
                <div className="w-28 h-5 rounded-full bg-neutral-200" />
                <div className="w-4/5 h-8 rounded-lg bg-neutral-200" />
                <div className="w-2/5 h-5 rounded bg-neutral-200" />
                <div className="w-1/3 h-10 rounded-lg bg-neutral-200 mt-4" />
                <div className="w-full h-24 rounded-2xl bg-neutral-200/70" />
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="h-12 rounded-xl bg-neutral-200" />
                  <div className="h-12 rounded-xl bg-neutral-200" />
                </div>
                <p className="text-xs font-semibold text-neutral-500 pt-2">
                  Loading product details...
                </p>
              </div>
            </div>
          </div>
        </div>

        <Footer />
      </main>
    );
  }

  // If product not found
  if (!product) {
    return (
      <main className="min-h-screen bg-[#F8FAF5] text-neutral-900 flex flex-col justify-between">
        <div>
          <div className="border-b border-neutral-200 bg-white/70 backdrop-blur-xs">
            <Navbar darkText={true} />
          </div>

          <div className="max-w-2xl mx-auto px-6 py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#081C15]">
              Product Not Found
            </h1>
            <p className="text-neutral-600 text-sm sm:text-base mt-2 max-w-md mx-auto">
              We couldn&apos;t find any item with ID &ldquo;{productId}&rdquo;. It may have been discontinued or moved to a different catalog.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Link
                to={categoryContext.url}
                className="inline-flex items-center gap-2 bg-[#1B4332] hover:bg-[#081C15] text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-[12px] shadow-sm transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to {categoryContext.name}</span>
              </Link>
            </div>
          </div>
        </div>

        <Footer />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8FAF5] text-neutral-900 flex flex-col justify-between font-sans">
      <div>
        {/* Shared GROVE Navbar with dark text styling */}
        <div className="border-b border-neutral-200/70 bg-white/80 backdrop-blur-xs sticky top-0 z-50">
          <Navbar darkText={true} />
        </div>

        {/* Sub-navbar Navigation Row: Left-Aligned Back Button */}
        <div className="border-b border-neutral-200/60 bg-white/50">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 lg:px-16 py-2 sm:py-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-[#1B4332] hover:text-[#081C15] bg-[#E9F3ED] hover:bg-[#d8ece0] px-3 py-1.5 rounded-[8px] transition-colors cursor-pointer select-none"
              aria-label="Back"
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[2.2]" />
              <span>Back</span>
            </button>

            <div className="text-xs text-neutral-500 hidden sm:flex items-center gap-2">
              <Link to={categoryContext.url} className="hover:text-[#1B4332] font-semibold transition-colors">
                {categoryContext.name}
              </Link>
              <span>/</span>
              <span className="text-neutral-900 font-bold truncate max-w-[260px]">{product.name}</span>
            </div>
          </div>
        </div>

        {/* Main Product Container */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 lg:px-16 py-6 sm:py-8 lg:py-10">
          {/* 3-Column Layout on Desktop: Gallery (5 cols) | Info (4 cols) | Purchase Card (3 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Column: Image Gallery */}
            <div className="lg:col-span-5 w-full">
              <ProductImageGallery product={activeProduct} />
            </div>

            {/* Middle Column: Product Information */}
            <div className="lg:col-span-4 w-full">
              <ProductInfoColumn 
                product={activeProduct} 
                onJumpToReviews={handleJumpToReviews}
                selectedVariantLabel={activeProduct?.variantLabel || ''}
                onSelectVariant={setSelectedVariantLabel}
              />
            </div>

            {/* Right Column: Sticky Purchase Panel */}
            <div className="lg:col-span-3 w-full lg:sticky lg:top-20 lg:self-start">
              <ProductPurchasePanel
                product={activeProduct}
                isWishlisted={isWishlisted(product.id)}
                onToggleWishlist={toggleWishlist}
                onAddToCart={addToCart}
                onBuyNow={handleBuyNow}
              />
            </div>
          </div>

          {/* Deep Details & Reviews Tabs */}
          <ProductSpecsAndReviewsTabs 
            product={product} 
            reviewsRef={reviewsRef}
            onReviewsLoaded={(data) => {
              setLiveProduct((prev) =>
                prev
                  ? { ...prev, rating: data.averageRating ?? prev.rating, reviewCount: data.totalReviews ?? prev.reviewCount }
                  : prev
              );
            }}
          />

          {/* Related Category Products */}
          {relatedProducts.length > 0 && (
            <section className="mt-14 pt-8 border-t border-neutral-200/80">
              <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B4332] uppercase tracking-wider mb-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#40916C]" />
                    <span>Frequently Bought Together</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#081C15] tracking-tight">
                    Related in {categoryContext.name}
                  </h3>
                </div>

                <Link
                  to={categoryContext.url}
                  className="text-xs font-bold text-[#1B4332] hover:underline"
                >
                  View full category &rarr;
                </Link>
              </div>

              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                {relatedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          )}

          {/* Recently Viewed Products */}
          {recentlyViewedProducts.length > 0 && (
            <section className="mt-14 pt-8 border-t border-neutral-200/80">
              <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-500 uppercase tracking-wider mb-1">
                <History className="w-3.5 h-3.5 text-neutral-600" />
                <span>Your Browsing History</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#081C15] tracking-tight mb-5">
                Recently Viewed Items
              </h3>

              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                {recentlyViewedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Floating Cart Indicator */}
      {totalCartCount > 0 && (
        <Link
          to="/cart"
          aria-label="View Shopping Cart"
          className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 z-40 bg-[#081C15] hover:bg-[#1B4332] active:scale-95 transition-all text-white rounded-full pl-3.5 sm:pl-4 pr-4 sm:pr-5 py-2 sm:py-2.5 shadow-2xl border border-[#52B788]/40 flex items-center gap-2.5 sm:gap-3 animate-in slide-in-from-bottom-4 duration-300 select-none cursor-pointer"
        >
          <div className="relative">
            <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-[#52B788]" />
            <span className="absolute -top-2 -right-2 bg-[#D4AF37] text-[#081C15] text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center">
              {totalCartCount}
            </span>
          </div>
          <span className="text-[11px] sm:text-xs font-bold">
            {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'} in cart
          </span>
        </Link>
      )}

      {/* Toast Notification when item added to cart */}
      {lastAddedItem && !buyNowNotification && (
        <div 
          role="status"
          aria-live="polite"
          className="fixed top-16 sm:top-20 right-4 sm:right-6 z-50 bg-[#081C15] text-white px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-[16px] shadow-2xl border border-[#52B788] flex items-center gap-2.5 sm:gap-3 animate-in fade-in slide-in-from-top-3 duration-200 max-w-[90vw]"
        >
          <div className="w-2 h-2 rounded-full bg-[#52B788] animate-ping shrink-0" />
          <div className="text-xs truncate">
            <p className="font-bold text-white">Added to Cart</p>
            <p className="text-neutral-300 truncate max-w-[180px] sm:max-w-[220px]">{lastAddedItem.name}</p>
          </div>
        </div>
      )}

      {/* Buy Now Notification Drawer */}
      {buyNowNotification && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md bg-[#081C15] text-white p-4 rounded-[20px] shadow-2xl border border-[#52B788] flex items-center justify-between gap-4 animate-in slide-in-from-bottom-6 duration-200"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#52B788]/20 flex items-center justify-center text-[#52B788] shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="text-xs truncate">
              <p className="font-bold text-white">Ready for Dispatch!</p>
              <p className="text-neutral-300 truncate">
                {buyNowNotification.quantity}x {buyNowNotification.product.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBuyNowNotification(null)}
              className="text-neutral-400 hover:text-white p-1 rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Reused GROVE Footer */}
      <Footer />
    </main>
  );
}

