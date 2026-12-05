import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { productsApi } from '../services/apiClient';
import { resolveBuiltInCategoryKey } from '../utils/categoryRouting';

export default function PromoBanner() {
  const [featuredDeals, setFeaturedDeals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    productsApi.getAll({ limit: 100, sort: 'rating' })
      .then((res) => {
        if (!mounted) return;
        const list = res?.products || res?.data?.products || res?.data || (Array.isArray(res) ? res : []);
        if (!Array.isArray(list) || list.length === 0) {
          setFeaturedDeals([]);
          return;
        }

        const discounted = list
          .map((p) => {
            const mrp = Number(p.mrp || p.price || 0);
            const price = Number(p.price || 0);
            const pct = mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
            const eff = Math.max(Number(p.discount || 0), pct);
            return { p, eff, mrp, price };
          })
          .filter(({ eff }) => eff >= 40)
          .sort((a, b) => b.eff - a.eff || Number(b.p.rating || 0) - Number(a.p.rating || 0))
          .slice(0, 2);

        setFeaturedDeals(
          discounted.map(({ p, eff, mrp, price }, idx) => {
            const pid = p.id || p._id;
            const catKey = resolveBuiltInCategoryKey(p.categoryName || p.category || '');
            const basePath =
              catKey === 'electronics'
                ? `/electronics/product/${pid}`
                : catKey === 'automotive'
                ? `/automotive/product/${pid}`
                : catKey === 'groceries'
                ? `/groceries/product/${pid}`
                : `/agriculture/product/${pid}`;

            return {
              id: pid,
              badge: `${eff}% Off`,
              badgeColor: idx === 0 ? '#FF383F' : '#8BCB45',
              name: p.name,
              price,
              mrp,
              image: p.image || (Array.isArray(p.images) && p.images[0]) || '/images/prod-tractor.png',
              href: basePath
            };
          })
        );
      })
      .catch(() => {
        if (mounted) setFeaturedDeals([]);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section className="w-full bg-[#141716] py-10 sm:py-14 md:py-20 relative overflow-hidden text-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 lg:px-16 relative z-10">
        <div className="bg-[#1C201F] border border-white/10 rounded-[24px] sm:rounded-[28px] p-5 sm:p-8 md:p-12 lg:p-14 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-10 shadow-2xl relative overflow-hidden">
          {/* Subtle crimson accent bar on card left */}
          <div className="absolute left-0 top-0 bottom-0 w-1.5 sm:w-2 bg-[#FF383F]" />

          {/* Left Text & CTA Content */}
          <div className="max-w-xl text-center lg:text-left w-full">
            <h2 
              className="text-[26px] min-[360px]:text-[30px] sm:text-[38px] lg:text-[48px] font-extrabold text-white tracking-[-0.03em] leading-[1.1] select-none"
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              Big Finds. Better Deals.
            </h2>

            <p className="text-neutral-300 text-xs sm:text-base md:text-lg font-normal mt-2 sm:mt-3.5 leading-relaxed">
              Discover standout 40%+ off deals across verified GROVE dealers.
            </p>

            {/* CTA Button */}
            <div className="mt-5 sm:mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 sm:gap-4">
              <a
                href="#best-sellers"
                className="inline-flex items-center justify-center gap-2 bg-[#FF383F] hover:bg-[#E22E35] text-white text-xs sm:text-[13.5px] font-bold px-6 sm:px-7 py-3 sm:py-3.5 rounded-full transition-colors duration-200 shadow-[0_4px_16px_rgba(255,56,63,0.3)]"
              >
                <span>Explore 40%+ Deals</span>
                <ArrowRight className="w-4 h-4 stroke-[2.2]" />
              </a>
              <span className="text-[11px] sm:text-xs text-neutral-400 font-medium text-center sm:text-left">
                40%+ off selected verified lines
              </span>
            </div>
          </div>

          {/* Right Live Product Deals Ensemble */}
          {(isLoading || featuredDeals.length > 0) && (
            <div className="flex items-center justify-center gap-3 sm:gap-4 flex-wrap max-w-lg w-full">
              {isLoading
                ? [0, 1].map((idx) => (
                    <div
                      key={`promo-skel-${idx}`}
                      className="bg-[#242928] border border-white/10 rounded-[18px] sm:rounded-[20px] p-3 sm:p-4 flex items-center gap-3 w-full sm:w-[235px] animate-pulse"
                    >
                      <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white/10 rounded-[12px] shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="w-12 h-2.5 bg-white/15 rounded" />
                        <div className="w-28 h-3.5 bg-white/15 rounded" />
                        <div className="w-16 h-3 bg-white/10 rounded" />
                      </div>
                    </div>
                  ))
                : featuredDeals.map((deal) => (
                    <Link
                      key={deal.id}
                      to={deal.href}
                      className="bg-[#242928] hover:bg-[#2b3130] border border-white/10 rounded-[18px] sm:rounded-[20px] p-3 sm:p-4 flex items-center gap-3 shadow-lg w-full sm:w-[235px] transition-colors cursor-pointer"
                    >
                      <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white rounded-[12px] sm:rounded-[14px] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src={deal.image}
                          alt={deal.name}
                          onError={(e) => { e.currentTarget.src = '/images/prod-tractor.png'; }}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="text-left min-w-0">
                        <span
                          className="text-[10px] font-extrabold tracking-wider block"
                          style={{ color: deal.badgeColor }}
                        >
                          {deal.badge}
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-white truncate">{deal.name}</h4>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-xs font-black text-neutral-200">
                            ₹{Number(deal.price || 0).toLocaleString('en-IN')}
                          </span>
                          {deal.mrp > deal.price && (
                            <span className="text-[10px] text-neutral-400 line-through">
                              ₹{Number(deal.mrp).toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
