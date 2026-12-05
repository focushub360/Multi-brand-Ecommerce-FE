import React from 'react';
import {
  ArrowUpDown,
  SlidersHorizontal,
  X,
  RotateCcw
} from 'lucide-react';
import { PRICE_RANGES } from '../../constants/groceriesConstants';

export default function GroceriesProductToolbar({
  totalProducts,
  filteredCount,
  startItem,
  endItem,
  selectedCategory,
  onSelectCategory,
  priceRange,
  onSelectPriceRange,
  selectedBrand,
  onSelectBrand,
  stockFilter,
  onSelectStockFilter,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  onResetFilters,
  onOpenMobileFilters,
  isLoading = false,
}) {
  const isFiltered =
    selectedCategory !== 'All' ||
    priceRange !== 'all' ||
    (selectedBrand && selectedBrand !== 'All') ||
    stockFilter !== 'all' ||
    searchQuery.trim() !== '';

  const activeFilterCount = [
    selectedCategory !== 'All',
    priceRange !== 'all',
    selectedBrand && selectedBrand !== 'All',
    stockFilter !== 'all',
    searchQuery.trim() !== '',
  ].filter(Boolean).length;

  const currentPriceLabel = PRICE_RANGES.find((r) => r.id === priceRange)?.label;

  return (
    <div className="w-full pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200/80">
        <div>
          <h3
            className="text-base sm:text-xl font-extrabold text-neutral-900 tracking-tight"
            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            Groceries &amp; Pantry Catalog
          </h3>
          <p className="text-xs text-neutral-500 font-medium mt-0.5">
            {isLoading ? (
              <span>Refreshing catalog...</span>
            ) : filteredCount === 0 ? (
              <span>No grocery items match the selected filters.</span>
            ) : (
              <span>
                Showing <span className="font-bold text-neutral-800">{startItem}–{endItem}</span> of{' '}
                <span className="font-bold text-neutral-800">{filteredCount}</span> products
                {totalProducts !== filteredCount && ` (filtered from ${totalProducts})`}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onOpenMobileFilters}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-neutral-300 bg-white text-xs font-bold text-neutral-800 hover:bg-neutral-50 shadow-2xs cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="bg-[#1B4332] text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-extrabold">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-[10px] border border-neutral-300 shadow-2xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
            <label htmlFor="groceries-sort-select" className="text-xs font-semibold text-neutral-500 hidden sm:inline">
              Sort by:
            </label>
            <select
              id="groceries-sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="text-xs font-bold text-neutral-800 bg-transparent outline-none cursor-pointer pr-1"
            >
              <option value="featured">Featured &amp; Popular</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating-desc">Top Rated</option>
              <option value="name-asc">Name: A–Z</option>
            </select>
          </div>
        </div>
      </div>

      {isFiltered && (
        <div className="flex flex-wrap items-center gap-2 pt-3">
          <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider mr-1">
            Active:
          </span>

          {selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className="inline-flex items-center gap-1 bg-emerald-50 text-[#1B4332] border border-emerald-200 px-2.5 py-1 rounded-full text-[11px] font-bold hover:bg-emerald-100 cursor-pointer transition-colors"
            >
              <span>Category: {selectedCategory}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {selectedBrand && selectedBrand !== 'All' && (
            <button
              type="button"
              onClick={() => onSelectBrand('All')}
              className="inline-flex items-center gap-1 bg-emerald-50 text-[#1B4332] border border-emerald-200 px-2.5 py-1 rounded-full text-[11px] font-bold hover:bg-emerald-100 cursor-pointer transition-colors"
            >
              <span>Brand: {selectedBrand}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {priceRange !== 'all' && currentPriceLabel && (
            <button
              type="button"
              onClick={() => onSelectPriceRange('all')}
              className="inline-flex items-center gap-1 bg-emerald-50 text-[#1B4332] border border-emerald-200 px-2.5 py-1 rounded-full text-[11px] font-bold hover:bg-emerald-100 cursor-pointer transition-colors"
            >
              <span>{currentPriceLabel}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {stockFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectStockFilter('all')}
              className="inline-flex items-center gap-1 bg-emerald-50 text-[#1B4332] border border-emerald-200 px-2.5 py-1 rounded-full text-[11px] font-bold hover:bg-emerald-100 cursor-pointer transition-colors"
            >
              <span>{stockFilter === 'in-stock' ? 'In Stock Only' : 'Limited Stock'}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {searchQuery.trim() !== '' && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="inline-flex items-center gap-1 bg-emerald-50 text-[#1B4332] border border-emerald-200 px-2.5 py-1 rounded-full text-[11px] font-bold hover:bg-emerald-100 cursor-pointer transition-colors"
            >
              <span>Search: &ldquo;{searchQuery.trim()}&rdquo;</span>
              <X className="w-3 h-3" />
            </button>
          )}

          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF383F] hover:text-[#d3272e] ml-auto cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Clear All</span>
          </button>
        </div>
      )}
    </div>
  );
}
