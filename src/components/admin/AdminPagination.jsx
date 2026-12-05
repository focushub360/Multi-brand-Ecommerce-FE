import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Reusable pagination footer for Admin data tables.
 * Displays item range, optional page size selector, numbered page buttons, and Prev/Next controls.
 */
export default function AdminPagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
  rightExtra = null
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = [1];
    if (safePage > 3) pages.push('...');
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    if (safePage < totalPages - 2) pages.push('...');
    pages.push(totalPages);
    return pages;
  };

  return (
    <div className="p-4 border-t border-[#C1C8C2]/40 bg-[#F8FAF8] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#717973] font-mono">
      <div className="flex items-center gap-3 flex-wrap">
        <span>
          Showing <strong className="text-[#012D1D]">{startItem}</strong>–<strong className="text-[#012D1D]">{endItem}</strong> of{' '}
          <strong className="text-[#012D1D]">{totalItems}</strong> records
        </span>
        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-7 px-2 rounded-lg bg-white border border-[#C1C8C2]/60 text-xs font-bold text-[#012D1D] cursor-pointer focus:outline-none focus:border-[#012D1D]"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
        {rightExtra}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
          className="h-8 px-2.5 rounded-lg bg-white border border-[#C1C8C2]/60 text-[#012D1D] font-bold flex items-center gap-1 hover:bg-[#F3FCF3] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {getPageNumbers().map((p, idx) =>
          p === '...' ? (
            <span key={`ellipsis-${idx}`} className="px-2 text-[#717973]">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`min-w-[32px] h-8 px-2 rounded-lg font-bold transition-colors cursor-pointer ${
                p === safePage
                  ? 'bg-[#012D1D] text-white shadow-2xs'
                  : 'bg-white border border-[#C1C8C2]/60 text-[#151D18] hover:bg-[#F3FCF3]'
              }`}
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
          className="h-8 px-2.5 rounded-lg bg-white border border-[#C1C8C2]/60 text-[#012D1D] font-bold flex items-center gap-1 hover:bg-[#F3FCF3] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
