import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Star, Heart } from 'lucide-react';
import { formatPrice } from '../utils/formatters';
import { useWishlist } from '../hooks/useWishlist';
import { resolveBuiltInCategoryKey, getBuiltInCategoryPath, getCategoryCardTheme } from '../utils/categoryRouting';

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const [imgSrc, setImgSrc] = useState(product?.image);

  const { isWishlisted, toggleWishlist } = useWishlist();

  if (!product) return null;

  // Resolve category navigation URL based on product ID prefix or category
  const productIdStr = String(product.id || '');
  const idLower = productIdStr.toLowerCase();
  const catKey = idLower.startsWith('ag-')
    ? 'agriculture'
    : idLower.startsWith('el-')
    ? 'electronics'
    : idLower.startsWith('au-')
    ? 'automotive'
    : idLower.startsWith('gr-')
    ? 'groceries'
    : resolveBuiltInCategoryKey(product.categoryName || product.category || '');

  const basePath = getBuiltInCategoryPath(catKey || product.categoryName || product.category || 'agriculture');
  const productUrl = productIdStr ? `${basePath}/product/${productIdStr}` : null;
  const cardTheme = getCategoryCardTheme(catKey || product.categoryName || product.category);
  const isFavorite = isWishlisted ? isWishlisted(product.id) : false;

  const handleWishlistToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (toggleWishlist) {
      toggleWishlist(product.id);
    }
  };

  const handleCardClick = (e) => {
    // If clicking on or inside the wishlist button, do not navigate
    if (e.target.closest('button')) return;
    if (productUrl) {
      navigate(productUrl);
    }
  };

  const handleImageError = () => {
    setImgSrc(product.fallbackImage || '/images/prod-tractor.png');
  };

  // Calculate discount percentage if not explicitly provided as a string
  const discountDisplay = product.discount || (
    product.originalPrice && product.price && Number(product.originalPrice) > Number(product.price)
      ? `${Math.round(((Number(product.originalPrice) - Number(product.price)) / Number(product.originalPrice)) * 100)}% OFF`
      : null
  );

  const isOutOfStock = product.stock !== undefined
    ? Number(product.stock) <= 0
    : (product.stockStatus === 'Out of Stock' || product.status === 'Draft' || product.inStock === false);

  const reviewCount = product.reviewCount ?? product.reviews;

  return (
    <div 
      onClick={handleCardClick}
      style={{ backgroundColor: cardTheme.bg, borderColor: cardTheme.border }}
      className={`rounded-[16px] p-2.5 sm:p-3.5 relative flex flex-col justify-between h-full shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-200 border group select-none min-w-0 ${
        productUrl ? 'cursor-pointer' : ''
      }`}
    >
      {/* Top Controls: Discount Badge / Out of Stock Badge & Wishlist Heart */}
      <div className="flex items-center justify-between w-full relative z-10 min-h-[20px] sm:min-h-[22px]">
        {isOutOfStock ? (
          <span className="bg-neutral-800 text-white text-[9px] sm:text-[10px] md:text-[10.5px] font-bold px-1.5 py-0.5 rounded-[5px] leading-tight select-none">
            Out of Stock
          </span>
        ) : discountDisplay ? (
          <span className="bg-[#FF383F] text-white text-[9px] sm:text-[10px] md:text-[10.5px] font-bold px-1.5 py-0.5 rounded-[5px] leading-tight select-none">
            {discountDisplay}
          </span>
        ) : (
          <span />
        )}

        <button
          type="button"
          aria-label={isFavorite ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          onClick={handleWishlistToggle}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer shrink-0 ${
            isFavorite
              ? 'bg-rose-50 text-[#FF383F] hover:bg-rose-100'
              : 'bg-white/90 text-neutral-500 hover:bg-rose-50 hover:text-[#FF383F]'
          }`}
        >
          <Heart
            className={`w-[18px] h-[18px] stroke-[2] transition-colors ${
              isFavorite ? 'fill-[#FF383F] text-[#FF383F]' : ''
            }`}
          />
        </button>
      </div>

      {/* Dedicated Product Image Area (Consistent Height, crisp white showcase frame) */}
      <div className="w-full h-[105px] min-[360px]:h-[115px] sm:h-[120px] md:h-[125px] lg:h-[130px] flex items-center justify-center my-1.5 overflow-hidden rounded-[12px] bg-white/95 border border-white/80 p-1.5">
        {productUrl ? (
          <Link 
            to={productUrl}
            onClick={(e) => e.stopPropagation()}
            className="w-full h-full flex items-center justify-center"
          >
            <img
              src={imgSrc}
              alt={product.name}
              onError={handleImageError}
              className="max-h-full max-w-full w-auto h-auto object-contain p-1 group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          </Link>
        ) : (
          <img
            src={imgSrc}
            alt={product.name}
            onError={handleImageError}
            className="max-h-full max-w-full w-auto h-auto object-contain p-1 group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        )}
      </div>

      {/* Product Details */}
      <div className="mt-1 flex flex-col min-w-0">
        {/* Rating and Reviews (rendered only when provided by data) */}
        {product.rating !== undefined && product.rating !== null ? (
          <div className="flex items-center gap-1">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400 stroke-none shrink-0" />
            <span className="text-[10.5px] sm:text-[11px] font-bold text-neutral-800">
              {product.rating}
            </span>
            {reviewCount !== undefined && reviewCount !== null && (
              <span className="text-[9.5px] sm:text-[10px] text-neutral-400 font-medium">
                ({reviewCount})
              </span>
            )}
          </div>
        ) : (
          <div className="min-h-[16px]" />
        )}

        {/* Product Title */}
        {productUrl ? (
          <Link
            to={productUrl}
            onClick={(e) => e.stopPropagation()}
            style={{ color: cardTheme.titleColor }}
            className="text-[11.5px] min-[360px]:text-[12px] sm:text-[12.5px] md:text-[13px] font-bold tracking-tight leading-snug line-clamp-2 mt-1 hover:opacity-80 transition-opacity break-words min-h-[30px] min-[360px]:min-h-[34px]"
            title={product.name}
          >
            {product.name}
          </Link>
        ) : (
          <h4 
            style={{ color: cardTheme.titleColor }}
            className="text-[11.5px] min-[360px]:text-[12px] sm:text-[12.5px] md:text-[13px] font-bold tracking-tight leading-snug line-clamp-2 mt-1 break-words min-h-[30px] min-[360px]:min-h-[34px]" 
            title={product.name}
          >
            {product.name}
          </h4>
        )}

        {/* Pricing Row with Flex Wrap and Safe Gap */}
        <div className="flex items-baseline gap-x-1.5 gap-y-0.5 mt-1 flex-wrap min-w-0">
          <span
            style={{ color: cardTheme.titleColor }}
            className="text-[12.5px] min-[360px]:text-[13px] sm:text-[13.5px] md:text-[14px] font-extrabold whitespace-nowrap"
          >
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-[9.5px] min-[360px]:text-[10px] sm:text-[10.5px] text-neutral-400 line-through font-medium whitespace-nowrap">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
