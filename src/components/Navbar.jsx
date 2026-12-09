import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  ArrowRight, 
  HelpCircle, 
  Menu, 
  X, 
  Sprout, 
  Smartphone, 
  Cog, 
  Store, 
  User,
  LogOut,
  ChevronDown,
  UserCheck,
  ShoppingBag,
  ShoppingCart,
  Heart,
  Package,
  MapPin,
  ShoppingBasket,
  LayoutGrid,
  Layers,
  Search
} from 'lucide-react';
import { getStoredCustomer, clearStoredCustomer } from '../utils/auth';
import { resolveBuiltInCategoryKey, getBuiltInCategoryPath } from '../utils/categoryRouting';
import { useWishlist } from '../hooks/useWishlist';
import { useCart } from '../hooks/useCart';
import { categoriesApi, productsApi } from '../services/apiClient';
import { formatPrice } from '../utils/formatters';

const DEFAULT_NAV_CATEGORIES = [
  { id: 'agriculture', slug: 'agriculture', name: 'Agriculture & Farming', icon: 'sprout' },
  { id: 'electronics', slug: 'electronics', name: 'Electronics & Gadgets', icon: 'smartphone' },
  { id: 'automotive', slug: 'automotive', name: 'Automotive & Spares', icon: 'cog' },
  { id: 'groceries', slug: 'groceries', name: 'Groceries & Essentials', icon: 'shoppingbasket' }
];

export default function Navbar({ darkText = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [customer, setCustomer] = useState(getStoredCustomer);
  const [categories, setCategories] = useState(DEFAULT_NAV_CATEGORIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const { wishlistCount } = useWishlist();
  const { totalCartCount } = useCart();

  const dropdownRef = useRef(null);
  const categoryDropdownRef = useRef(null);
  const desktopSearchRef = useRef(null);
  const mobileSearchRef = useRef(null);

  // Fetch live categories from backend database
  useEffect(() => {
    let isMounted = true;
    categoriesApi.getAll()
      .then((res) => {
        if (!isMounted) return;
        const raw = res?.data || res?.categories || (Array.isArray(res) ? res : []);
        if (Array.isArray(raw) && raw.length > 0) {
          const activeOnly = raw.filter((c) => (c.status || 'Active').toLowerCase() === 'active');
          if (activeOnly.length > 0) {
            setCategories(activeOnly);
          }
        }
      })
      .catch((err) => {
        console.warn('Navbar categories load fallback:', err.message);
      });
    return () => { isMounted = false; };
  }, []);

  const getCategoryUrl = (slug, name, icon) => {
    return getBuiltInCategoryPath(slug || name, icon);
  };

  const getCategoryIcon = (slug, iconName) => {
    const key = resolveBuiltInCategoryKey(slug, iconName);
    if (key === 'agriculture') return Sprout;
    if (key === 'electronics') return Smartphone;
    if (key === 'automotive') return Cog;
    if (key === 'groceries') return ShoppingBasket;
    const iconKey = (iconName || slug || '').toLowerCase();
    if (iconKey === 'heart') return Heart;
    return Layers;
  };

  // Sync customer state with auth events and storage
  useEffect(() => {
    const handleAuthChange = () => {
      setCustomer(getStoredCustomer());
    };

    window.addEventListener('grove_auth_changed', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);

    return () => {
      window.removeEventListener('grove_auth_changed', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setAccountDropdownOpen(false);
      }
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target)) {
        setCategoryDropdownOpen(false);
      }
      if (
        desktopSearchRef.current &&
        !desktopSearchRef.current.contains(event.target) &&
        (!mobileSearchRef.current || !mobileSearchRef.current.contains(event.target))
      ) {
        setSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Detect active category route so search is scoped inside category pages & global on Home
  const scopedCategory = useMemo(() => {
    const p = (location.pathname || '').toLowerCase();
    if (p.startsWith('/agriculture')) {
      return { key: 'agriculture', name: 'Agriculture & Farming', label: 'Agriculture' };
    }
    if (p.startsWith('/electronics')) {
      return { key: 'electronics', name: 'Electronics & Gadgets', label: 'Electronics' };
    }
    if (p.startsWith('/automotive')) {
      return { key: 'automotive', name: 'Automotive & Spare Parts', label: 'Automotive' };
    }
    if (p.startsWith('/groceries')) {
      return { key: 'groceries', name: 'Groceries', label: 'Groceries' };
    }
    if (p.startsWith('/category/')) {
      const slug = p.replace('/category/', '').split('/')[0];
      const matched = categories.find((c) => (c.slug || '').toLowerCase() === slug);
      return {
        key: resolveBuiltInCategoryKey(slug, matched?.icon) || slug,
        name: matched?.name || slug,
        label: matched?.name || slug
      };
    }
    return null;
  }, [location.pathname, categories]);

  // Live debounced product search
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(() => {
      const params = { q, search: q, limit: 8 };
      if (scopedCategory?.name) {
        params.category = scopedCategory.name;
      }

      productsApi
        .getAll(params)
        .then((res) => {
          if (cancelled) return;
          const raw = Array.isArray(res) ? res : res?.products || res?.data || [];
          const filtered = scopedCategory
            ? raw.filter((item) => {
                const itemCatKey = resolveBuiltInCategoryKey(item.categoryName || item.category || '');
                const itemCatName = String(item.categoryName || item.category || '').toLowerCase();
                return (
                  (scopedCategory.key && itemCatKey === scopedCategory.key) ||
                  itemCatName.includes(scopedCategory.label.toLowerCase()) ||
                  itemCatName.includes(scopedCategory.name.toLowerCase())
                );
              })
            : raw;
          setSearchResults(filtered.slice(0, 8));
        })
        .catch(() => {
          if (!cancelled) setSearchResults([]);
        })
        .finally(() => {
          if (!cancelled) setIsSearching(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, scopedCategory]);

  const getProductDetailUrl = (product) => {
    const pid = product.id || product._id;
    const catKey = resolveBuiltInCategoryKey(product.categoryName || product.category || '');
    const base = getBuiltInCategoryPath(catKey || product.categoryName || 'agriculture');
    return `${base}/product/${pid}`;
  };

  const handleSelectProduct = (product) => {
    setSearchFocused(false);
    setMobileSearchOpen(false);
    setSearchQuery('');
    navigate(getProductDetailUrl(product));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      handleSelectProduct(searchResults[0]);
    }
  };

  // Close mobile menu on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    if (mobileMenuOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleCustomerLogout = () => {
    clearStoredCustomer();
    setAccountDropdownOpen(false);
    setMobileMenuOpen(false);
    navigate('/', { replace: true });
  };

  const customerInitials = customer?.name
    ? customer.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'HP';

  return (
    <header className="w-full relative z-[100]">
      <nav 
        aria-label="Main Navigation" 
        className="w-full bg-transparent py-4 sm:py-5 px-4 sm:px-6 md:px-10 lg:px-16 max-w-[1440px] mx-auto flex items-center justify-between gap-3 lg:gap-4"
      >
        {/* Brand Logo & Desktop Categories Dropdown */}
        <div className="flex items-center gap-3 sm:gap-5 shrink-0">
          <Link 
            to="/" 
            className={`font-extrabold text-[26px] sm:text-[30px] md:text-[32px] tracking-[-0.03em] font-sans select-none hover:opacity-95 transition-opacity focus:outline-none ${
              darkText ? 'text-[#1B4332]' : 'text-white'
            }`}
            style={{ letterSpacing: '-0.02em' }}
          >
            GROVE
          </Link>

          {/* Desktop Categories Dropdown */}
          <div className="hidden md:block relative" ref={categoryDropdownRef}>
            <button
              type="button"
              onClick={() => setCategoryDropdownOpen((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                darkText
                  ? 'bg-[#EBF4EE] text-[#1B4332] border-[#1B4332]/20 hover:bg-[#dbeee1]'
                  : 'bg-white/15 text-white border-white/20 hover:bg-white/25 backdrop-blur-xs'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#8BCB45]" />
              <span>Categories</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${categoryDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {categoryDropdownOpen && (
              <div className="absolute left-0 mt-2 w-64 bg-white rounded-[20px] shadow-2xl border border-neutral-200/90 py-2.5 z-[9999] animate-in fade-in slide-in-from-top-2 duration-150 text-neutral-900">
                <div className="px-4 py-1.5 border-b border-neutral-100 flex items-center justify-between">
                  <span className="text-[10.5px] font-mono font-bold uppercase text-neutral-400">Marketplace Catalog</span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200">
                    {categories.length} Categories
                  </span>
                </div>
                <div className="py-1 max-h-[320px] overflow-y-auto">
                  {categories.map((cat) => {
                    const Icon = getCategoryIcon(cat.slug, cat.icon);
                    const url = getCategoryUrl(cat.slug);
                    return (
                      <Link
                        key={cat.id || cat._id || cat.slug}
                        to={url}
                        onClick={() => setCategoryDropdownOpen(false)}
                        className="flex items-center justify-between px-4 py-2 text-xs text-neutral-700 hover:bg-[#F3FCF3] hover:text-[#012D1D] transition-colors font-medium group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-[#EBF4EE] group-hover:bg-[#012D1D] group-hover:text-[#AEEECB] text-[#1B4332] flex items-center justify-center transition-colors shrink-0">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <span className="truncate font-bold text-xs">{cat.name}</span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-[#012D1D] transition-transform group-hover:translate-x-0.5 shrink-0" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Product Search Bar (>= md) */}
        <div ref={desktopSearchRef} className="hidden md:block relative flex-1 min-w-0">
          <form onSubmit={handleSearchSubmit} className="relative group">
            <Search
              className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors z-10 ${
                darkText
                  ? 'text-neutral-500 group-focus-within:text-[#1B4332]'
                  : 'text-white/75 group-focus-within:text-neutral-600'
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={scopedCategory ? `Search in ${scopedCategory.label}...` : 'Search products, brands...'}
              aria-label="Search products"
              className={`w-full h-10 pl-10 pr-8 rounded-full text-xs sm:text-[13px] font-medium outline-none transition-all border ${
                darkText
                  ? 'bg-neutral-100/90 border-neutral-200 text-neutral-900 placeholder:text-neutral-500 focus:bg-white focus:border-[#1B4332]'
                  : 'bg-white/12 border-white/20 text-white placeholder:text-white/70 focus:bg-white focus:text-neutral-900 focus:placeholder:text-neutral-400 focus:border-white'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {searchFocused && searchQuery.trim().length >= 2 && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden z-[9999] text-neutral-900">
              {isSearching ? (
                <div className="px-4 py-4 text-xs text-neutral-500 text-center">Searching products...</div>
              ) : searchResults.length === 0 ? (
                <div className="px-4 py-4 text-xs text-neutral-500 text-center">
                  No products found for &ldquo;{searchQuery.trim()}&rdquo;
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 max-h-80 overflow-y-auto">
                  {searchResults.map((p) => (
                    <button
                      key={p.id || p._id}
                      type="button"
                      onClick={() => handleSelectProduct(p)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F3FCF3] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.image || p.images?.[0] || '/images/prod-tractor.png'}
                          alt={p.name}
                          onError={(e) => {
                            e.currentTarget.src = '/images/prod-tractor.png';
                          }}
                          className="w-9 h-9 rounded-lg object-contain bg-neutral-50 border border-neutral-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-neutral-900 truncate">{p.name}</p>
                          <p className="text-[11px] text-neutral-500 truncate">
                            {p.subcategory || p.categoryName || 'GROVE'}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#0A3325] shrink-0 tabular-nums">
                        {formatPrice(p.price)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Desktop Navigation Controls (>= md / 768px) */}
        <div className="hidden md:flex items-center gap-4 lg:gap-6">
          {/* Wishlist Link */}
          <Link
            to="/wishlist"
            className={`relative p-2 rounded-full transition-colors flex items-center justify-center ${
              darkText
                ? 'text-neutral-700 hover:text-[#1B4332] hover:bg-[#EBF4EE]'
                : 'text-white/90 hover:text-white hover:bg-white/10'
            }`}
            title="Wishlist"
            aria-label="Wishlist"
          >
            <Heart className="w-5 h-5" />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-emerald-600 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center px-1 border-2 border-white shadow-xs">
                {wishlistCount}
              </span>
            )}
          </Link>

          {/* Cart Link */}
          <Link
            to="/cart"
            className={`relative p-2 rounded-full transition-colors flex items-center justify-center ${
              darkText
                ? 'text-neutral-700 hover:text-[#1B4332] hover:bg-[#EBF4EE]'
                : 'text-white/90 hover:text-white hover:bg-white/10'
            }`}
            title="Shopping Cart"
            aria-label="Shopping Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {totalCartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-[#1B4332] text-white text-[10px] font-extrabold rounded-full flex items-center justify-center px-1 border-2 border-white shadow-xs">
                {totalCartCount}
              </span>
            )}
          </Link>

          {customer ? (
            /* Authenticated Customer Dropdown */
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setAccountDropdownOpen((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                  darkText
                    ? 'bg-[#EBF4EE] text-[#1B4332] border-[#1B4332]/20 hover:bg-[#dbeee1]'
                    : 'bg-white/15 text-white border-white/20 hover:bg-white/25 backdrop-blur-xs'
                }`}
              >
                <div className="w-6 h-6 rounded-full bg-[#1B4332] text-white flex items-center justify-center text-[10.5px] font-extrabold">
                  {customerInitials}
                </div>
                <span className="truncate max-w-[120px]">{customer.name}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${accountDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {accountDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-[18px] shadow-2xl border border-neutral-200/90 py-2 z-[9999] animate-in fade-in slide-in-from-top-2 duration-150 text-neutral-900">
                  {/* Account Header */}
                  <div className="px-4 py-2.5 border-b border-neutral-100">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-extrabold text-sm text-[#081C15] truncate">{customer.name}</span>
                      <span className="bg-[#E9F3ED] text-[#1B4332] text-[10px] font-extrabold px-1.5 py-0.5 rounded-md">Customer</span>
                    </div>
                    <p className="text-[11px] text-neutral-500 truncate">{customer.email}</p>
                  </div>

                  {/* Customer Orders & Account Links */}
                  <div className="py-1 border-b border-neutral-100">
                    <Link
                      to="/account/orders"
                      onClick={() => setAccountDropdownOpen(false)}
                      className="flex items-center justify-between px-4 py-2 text-xs text-neutral-800 hover:bg-[#F8FAF8] hover:text-[#1B4332] transition-colors font-semibold"
                    >
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-[#1B4332]" />
                        <span>My Orders</span>
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 -rotate-90 text-neutral-400" />
                    </Link>

                    <Link
                      to="/account/addresses"
                      onClick={() => setAccountDropdownOpen(false)}
                      className="flex items-center justify-between px-4 py-2 text-xs text-neutral-800 hover:bg-[#F8FAF8] hover:text-[#1B4332] transition-colors font-semibold"
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#1B4332]" />
                        <span>Saved Addresses</span>
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 -rotate-90 text-neutral-400" />
                    </Link>

                    <Link
                      to="/wishlist"
                      onClick={() => setAccountDropdownOpen(false)}
                      className="flex items-center justify-between px-4 py-2 text-xs text-neutral-800 hover:bg-[#F8FAF8] hover:text-[#1B4332] transition-colors font-semibold"
                    >
                      <div className="flex items-center gap-2">
                        <Heart className="w-4 h-4 text-emerald-600" />
                        <span>My Wishlist</span>
                      </div>
                      {wishlistCount > 0 && (
                        <span className="text-[11px] font-bold text-[#1B4332] bg-[#E9F3ED] px-1.5 py-0.2 rounded-full">
                          {wishlistCount}
                        </span>
                      )}
                    </Link>

                    <Link
                      to="/cart"
                      onClick={() => setAccountDropdownOpen(false)}
                      className="flex items-center justify-between px-4 py-2 text-xs text-neutral-800 hover:bg-[#F8FAF8] hover:text-[#1B4332] transition-colors font-semibold"
                    >
                      <div className="flex items-center gap-2">
                        <ShoppingCart className="w-4 h-4 text-[#1B4332]" />
                        <span>Shopping Cart</span>
                      </div>
                      {totalCartCount > 0 && (
                        <span className="text-[11px] font-bold text-white bg-[#1B4332] px-1.5 py-0.2 rounded-full">
                          {totalCartCount}
                        </span>
                      )}
                    </Link>

                    <Link
                      to="/account/support"
                      onClick={() => setAccountDropdownOpen(false)}
                      className="flex items-center justify-between px-4 py-2 text-xs text-neutral-800 hover:bg-[#F8FAF8] hover:text-[#1B4332] transition-colors font-semibold"
                    >
                      <div className="flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-[#1B4332]" />
                        <span>Help &amp; Support</span>
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 -rotate-90 text-neutral-400" />
                    </Link>
                  </div>

                  {/* Sign Out Action */}
                  <div className="pt-1 border-t border-neutral-100">
                    <button
                      type="button"
                      onClick={handleCustomerLogout}
                      className="w-full flex items-center gap-2 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors text-left cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className={`text-sm font-semibold tracking-tight transition-colors duration-200 ${
                darkText ? 'text-neutral-700 hover:text-[#1B4332]' : 'text-white/95 hover:text-white'
              }`}
            >
              Sign In
            </Link>
          )}

          <Link
            to="/become-a-dealer"
            className={`inline-flex items-center gap-1.5 text-sm font-semibold px-4 md:px-5 py-2 rounded-full transition-all duration-200 shadow-sm hover:shadow active:scale-[0.98] ${
              darkText 
                ? 'bg-[#1B4332] hover:bg-[#081C15] text-white' 
                : 'bg-[#F7F4ED] hover:bg-white text-[#0A3325]'
            }`}
          >
            <span>Become a Dealer</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[2.2] ml-0.5" />
          </Link>

          <Link
            to={customer ? "/account/support" : "/login?redirect=/account/support"}
            className={`inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight transition-colors duration-200 ${
              darkText ? 'text-neutral-700 hover:text-[#1B4332]' : 'text-white/95 hover:text-white'
            }`}
          >
            <HelpCircle className="w-4 h-4 stroke-[2]" />
            <span>Help</span>
          </Link>
        </div>

        {/* Mobile Navigation Controls (< md / 768px) */}
        <div className="flex md:hidden items-center gap-1.5 sm:gap-2.5">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((prev) => !prev);
              setMobileMenuOpen(false);
            }}
            aria-label="Search products"
            className={`p-2.5 rounded-full transition-colors flex items-center justify-center cursor-pointer ${
              darkText
                ? 'text-neutral-700 hover:text-[#1B4332] hover:bg-neutral-100'
                : 'text-white/95 hover:text-white hover:bg-white/10'
            }`}
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Wishlist Link Mobile */}
          <Link
            to="/wishlist"
            className={`relative p-2.5 rounded-full transition-colors flex items-center justify-center ${
              darkText
                ? 'text-neutral-700 hover:text-[#1B4332] hover:bg-neutral-100'
                : 'text-white/95 hover:text-white hover:bg-white/10'
            }`}
            aria-label="Wishlist"
          >
            <Heart className="w-5 h-5" />
            {wishlistCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] bg-emerald-600 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center px-1 border border-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          {/* Cart Link Mobile */}
          <Link
            to="/cart"
            className={`relative p-2.5 rounded-full transition-colors flex items-center justify-center ${
              darkText
                ? 'text-neutral-700 hover:text-[#1B4332] hover:bg-neutral-100'
                : 'text-white/95 hover:text-white hover:bg-white/10'
            }`}
            aria-label="Shopping Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {totalCartCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] bg-[#1B4332] text-white text-[10px] font-extrabold rounded-full flex items-center justify-center px-1 border border-white">
                {totalCartCount}
              </span>
            )}
          </Link>

          {!customer && (
            <Link
              to="/login"
              className={`text-sm font-semibold px-3 py-1.5 rounded-full transition-colors ${
                darkText 
                  ? 'text-[#1B4332] hover:bg-[#1B4332]/10' 
                  : 'text-white/95 hover:bg-white/10'
              }`}
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
              darkText
                ? 'text-[#1B4332] hover:bg-neutral-200/60'
                : 'text-white hover:bg-white/15'
            }`}
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6 stroke-[2.2]" />
            ) : (
              <Menu className="w-6 h-6 stroke-[2.2]" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Expandable Product Search Bar */}
      {mobileSearchOpen && (
        <div ref={mobileSearchRef} className="md:hidden px-4 pb-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={scopedCategory ? `Search in ${scopedCategory.label}...` : 'Search products, brands...'}
              aria-label="Search products mobile"
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-white border border-neutral-200 text-sm font-medium text-neutral-900 placeholder:text-neutral-400 outline-none shadow-lg"
            />
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                setSearchQuery('');
                setSearchResults([]);
              }}
              aria-label="Close search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
            >
              <X className="w-4 h-4" />
            </button>
          </form>

          {searchQuery.trim().length >= 2 && (
            <div className="mt-2 bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden text-neutral-900">
              {isSearching ? (
                <div className="px-4 py-3 text-xs text-neutral-500 text-center">Searching products...</div>
              ) : searchResults.length === 0 ? (
                <div className="px-4 py-3 text-xs text-neutral-500 text-center">
                  No products found for &ldquo;{searchQuery.trim()}&rdquo;
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 max-h-72 overflow-y-auto">
                  {searchResults.map((p) => (
                    <button
                      key={p.id || p._id}
                      type="button"
                      onClick={() => handleSelectProduct(p)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F3FCF3]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={p.image || p.images?.[0] || '/images/prod-tractor.png'}
                          alt={p.name}
                          onError={(e) => {
                            e.currentTarget.src = '/images/prod-tractor.png';
                          }}
                          className="w-8 h-8 rounded-lg object-contain bg-neutral-50 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-neutral-900 truncate">{p.name}</p>
                          <p className="text-[11px] text-neutral-500 truncate">
                            {p.subcategory || p.categoryName || 'GROVE'}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#0A3325] shrink-0 tabular-nums">
                        {formatPrice(p.price)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Accessible Mobile Dropdown Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-[64px] sm:top-[72px] z-50 px-4 pt-2 pb-6 animate-in slide-in-from-top-3 duration-200">
          <div 
            className={`rounded-[20px] p-5 shadow-2xl border ${
              darkText
                ? 'bg-white text-neutral-900 border-neutral-200'
                : 'bg-[#082218] text-white border-white/15 shadow-black/40'
            }`}
          >
            {/* Authenticated Customer Info Banner in Mobile Menu */}
            {customer && (
              <div className={`mb-4 pb-3.5 border-b ${darkText ? 'border-neutral-200' : 'border-white/12'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="min-w-0">
                    <span className="font-semibold text-sm block truncate">{customer.name}</span>
                    <p className="text-xs opacity-70 truncate">{customer.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCustomerLogout}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 hover:text-red-300 px-2.5 py-1.5 rounded-lg cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Logout</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/account/orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold transition-colors ${
                      darkText ? 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900' : 'bg-white/10 hover:bg-white/15 text-white'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5 text-[#8BCB45] shrink-0" />
                    <span>My Orders</span>
                  </Link>

                  <Link
                    to="/account/addresses"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold transition-colors ${
                      darkText ? 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900' : 'bg-white/10 hover:bg-white/15 text-white'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#8BCB45] shrink-0" />
                    <span>Addresses</span>
                  </Link>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <div className="px-2 pt-1 pb-1 text-xs font-semibold opacity-65">
                Categories
              </div>
              {categories.map((cat) => {
                const Icon = getCategoryIcon(cat.slug, cat.icon);
                const url = getCategoryUrl(cat.slug);
                return (
                  <Link
                    key={cat.id || cat._id || cat.slug}
                    to={url}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between p-2.5 rounded-[12px] text-xs sm:text-sm font-semibold transition-colors ${
                      darkText
                        ? 'hover:bg-neutral-100 text-[#1B4332]'
                        : 'hover:bg-white/10 text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-[#8BCB45] shrink-0" />
                      <span className="truncate">{cat.name}</span>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 -rotate-90 opacity-50 shrink-0" />
                  </Link>
                );
              })}

              <div className={`my-2 border-t ${darkText ? 'border-neutral-200' : 'border-white/12'}`} />

              <Link
                to="/become-a-dealer"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between p-2.5 rounded-[12px] text-xs sm:text-sm font-semibold transition-colors ${
                  darkText
                    ? 'hover:bg-neutral-100 text-[#1B4332]'
                    : 'hover:bg-white/10 text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Store className="w-4 h-4 text-amber-400" />
                  <span>Become a Dealer</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 -rotate-90 opacity-50 shrink-0" />
              </Link>

              <Link
                to={customer ? "/account/support" : "/login?redirect=/account/support"}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between p-2.5 rounded-[12px] text-xs sm:text-sm font-semibold transition-colors ${
                  darkText
                    ? 'hover:bg-neutral-100 text-neutral-700'
                    : 'hover:bg-white/10 text-white/90'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <HelpCircle className="w-4 h-4 text-neutral-400" />
                  <span>Help &amp; Support</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 -rotate-90 opacity-50 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
