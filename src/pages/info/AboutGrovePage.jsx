import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sprout, Smartphone, Cog, ShoppingBasket, ArrowRight } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

export default function AboutGrovePage() {
  useEffect(() => {
    document.title = 'About GROVE | GROVE Marketplace';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-neutral-900 flex flex-col">
      <div className="border-b border-neutral-200/70 bg-white sticky top-0 z-30">
        <Navbar darkText={true} />
      </div>

      <main className="flex-1">
        {/* Editorial Intro */}
        <section className="bg-[#0A3325] text-white py-14 sm:py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10">
            <h1
              className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-tight max-w-3xl"
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              Built to connect verified regional dealers with buyers who need gear that lasts.
            </h1>
            <p className="text-sm sm:text-base text-neutral-300 mt-4 max-w-2xl leading-relaxed">
              GROVE brings agricultural machinery, precision electronics, automotive spare parts, and everyday pantry essentials into one transparent marketplace — backed by GST-verified sellers and clear return policies.
            </p>
          </div>
        </section>

        {/* Pillars */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-neutral-200/80 p-6 space-y-2">
              <h2 className="text-base font-bold text-neutral-900">Verified dealers only</h2>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                Every merchant on GROVE completes GSTIN, PAN, and bank verification before listing products, ensuring authentic OEM parts and fair regional pricing.
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-neutral-200/80 p-6 space-y-2">
              <h2 className="text-base font-bold text-neutral-900">End-to-end order visibility</h2>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                From placement to depot dispatch, delivery, and return resolution, buyers and dealers share one live timeline.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-neutral-900">What you can source on GROVE</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Agriculture', to: '/agriculture', icon: Sprout },
                { label: 'Electronics', to: '/electronics', icon: Smartphone },
                { label: 'Automotive', to: '/automotive', icon: Cog },
                { label: 'Groceries', to: '/groceries', icon: ShoppingBasket }
              ].map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.to}
                    to={cat.to}
                    className="bg-white hover:bg-[#F3FCF3] border border-neutral-200/80 rounded-2xl p-4 flex items-center gap-3 transition-colors"
                  >
                    <Icon className="w-5 h-5 text-[#0A3325] shrink-0" />
                    <span className="text-sm font-bold text-neutral-900">{cat.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200/80 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-neutral-900">Want to sell your catalog on GROVE?</h2>
              <p className="text-xs sm:text-sm text-neutral-600 mt-1">
                Apply as an authorized dealer and reach buyers across India.
              </p>
            </div>
            <Link
              to="/become-a-dealer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A3325] hover:bg-[#07261B] text-white text-xs sm:text-sm font-bold shrink-0 w-fit"
            >
              <span>Become a Dealer</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
