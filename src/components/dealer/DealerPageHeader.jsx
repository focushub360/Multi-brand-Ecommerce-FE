import React from 'react';

export default function DealerPageHeader({
  title,
  subtitle,
  actions
}) {
  return (
    <div className="flex flex-col gap-1.5 pb-3 border-b border-[#DDE3DE]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1
            className="text-xl sm:text-2xl lg:text-[26px] font-semibold text-[#0F1F18] tracking-[-0.02em] leading-tight"
            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[#5A655E] font-normal leading-relaxed max-w-3xl">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex items-center gap-2.5 shrink-0 self-start md:self-auto">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
