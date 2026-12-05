import React from 'react';
import Navbar from './Navbar';
import CategoryCards from './CategoryCards';

export default function Hero() {
  return (
    <section className="relative bg-[#0A3325] pt-0 pb-9 sm:pb-12 lg:pb-14 overflow-visible">
      {/* Integrated Transparent Navbar */}
      <Navbar />

      {/* Hero Wordmark & Supporting Line Container */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 lg:px-16 pt-4 sm:pt-6 md:pt-7 flex flex-col items-center text-center">
        <div className="w-full max-w-[300px] min-[360px]:max-w-[330px] sm:max-w-[520px] md:max-w-[640px] lg:max-w-[720px] flex items-center justify-center">
          <img
            src="/images/grove-hero-wordmark.png"
            alt="GROVE multi-category marketplace — Agriculture, Groceries, Automotive, Electronics, and Delivery"
            loading="eager"
            fetchPriority="high"
            className="w-full h-auto max-h-[115px] sm:max-h-[175px] md:max-h-[215px] lg:max-h-[240px] object-contain mx-auto select-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.32)]"
          />
        </div>

        {/* Supporting Line (Classic GROVE! Brush Style) */}
        <h1 className="text-white/95 text-[15px] sm:text-lg md:text-[22px] font-normal mt-3 sm:mt-4 tracking-[-0.01em] flex items-center justify-center gap-2 flex-wrap px-2">
          <span>Discover best products on</span>
          <span
            className="text-[#8BCB45] text-2xl sm:text-[28px] md:text-[32px] font-bold tracking-wide italic inline-block relative"
            style={{
              fontFamily: "'Caveat', cursive",
              transform: 'rotate(-2deg)',
            }}
          >
            GROVE!
            <svg
              className="absolute -bottom-1 left-0 w-full h-[6px] text-[#8BCB45]"
              viewBox="0 0 80 8"
              fill="none"
            >
              <path d="M2 5C25 1.5 55 2.5 78 6.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
      </div>

      {/* Category Cards in natural responsive flow: 4 cards per row */}
      <div className="mt-6 sm:mt-8 lg:mt-9 w-full relative z-20">
        <CategoryCards />
      </div>
    </section>
  );
}
