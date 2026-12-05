import React from 'react';
import { Link } from 'react-router-dom';
import { PackageSearch, RotateCcw, Info, HelpCircle } from 'lucide-react';

const SUPPORT_CHANNELS = [
  {
    title: 'Track your order',
    description: 'Open My Orders to view live dispatch milestones, courier updates, and delivery status.',
    actionLabel: 'Go to My Orders',
    to: '/account/orders',
    icon: PackageSearch,
  },
  {
    title: 'Returns and refunds',
    description: 'Start a replacement request or read our 7-day buyer protection terms.',
    actionLabel: 'View policy',
    to: '/returns-and-refunds',
    icon: RotateCcw,
  },
  {
    title: 'About GROVE',
    description: 'Learn how we connect verified regional dealers with buyers across four core categories.',
    actionLabel: 'Read our story',
    to: '/about',
    icon: Info,
  },
];

export default function MarketplaceSupportSection() {
  return (
    <section
      aria-label="Order and Buyer Support"
      className="w-full bg-[#FAF9F6] py-14 sm:py-20 border-b border-[#D8DDD9]"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="bg-white border border-[#D8DDD9] rounded-[20px] p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left Column: Direct buyer assistance promise */}
            <div className="lg:col-span-5 flex flex-col items-start text-left">
              <div className="w-10 h-10 rounded-xl bg-[#0A3325]/8 text-[#0A3325] flex items-center justify-center mb-5">
                <HelpCircle className="w-5 h-5 stroke-[1.9]" />
              </div>

              <h2 className="text-[26px] sm:text-[32px] font-semibold text-[#0F1714] tracking-[-0.025em] leading-[1.18]">
                Support for every order
              </h2>

              <p className="mt-3 text-sm sm:text-[15px] text-[#525C57] leading-relaxed max-w-[44ch]">
                Check delivery progress, start a return, or get GST invoice help directly from our support desk.
              </p>

              <Link
                to="/help"
                className="mt-7 inline-flex items-center justify-center px-6 py-3 bg-[#0A3325] hover:bg-[#07261B] text-white text-sm font-semibold rounded-[12px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0A3325] focus:ring-offset-2"
              >
                Open Help Center
              </Link>
            </div>

            {/* Right Column: Ruled directory of direct buyer links */}
            <div className="lg:col-span-7 divide-y divide-[#D8DDD9] border-t border-b border-[#D8DDD9]">
              {SUPPORT_CHANNELS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group py-5 first:pt-4 last:pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6 text-left hover:bg-[#FAF9F6]/70 -mx-2 px-2 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-[#0A3325]"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="mt-0.5 text-[#0A3325] shrink-0">
                        <Icon className="w-[18px] h-[18px] stroke-[1.8]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[15px] sm:text-base font-semibold text-[#0F1714] group-hover:text-[#0A3325] transition-colors">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 text-xs sm:text-[13.5px] text-[#525C57] leading-snug max-w-[54ch]">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs sm:text-[13px] font-semibold text-[#0A3325] underline decoration-[#D8DDD9] underline-offset-4 group-hover:decoration-[#0A3325] shrink-0 pl-8 sm:pl-0">
                      {item.actionLabel}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
