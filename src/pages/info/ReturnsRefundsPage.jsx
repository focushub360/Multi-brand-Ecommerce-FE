import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, ShieldCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

const RETURN_STEPS = [
  {
    step: '01',
    title: 'Open your delivered order',
    detail: 'Visit My Orders and choose the delivered item you want to return within the product’s eligible return window.'
  },
  {
    step: '02',
    title: 'Select an eligible option & reason',
    detail: 'Choose from the dealer’s supported return options (Return & Refund, Replacement, or Damaged/Defective) and confirm your reason.'
  },
  {
    step: '03',
    title: 'Dealer review & pickup',
    detail: 'The fulfilling dealer reviews your request. Once accepted, pickup or replacement dispatch is scheduled.'
  },
  {
    step: '04',
    title: 'Refund or replacement completed',
    detail: 'Track every stage live in the Return Tracker until the refund or replacement is marked completed.'
  }
];

export default function ReturnsRefundsPage() {
  useEffect(() => {
    document.title = 'Returns & Refunds Policy | GROVE Marketplace';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-neutral-900 flex flex-col">
      <div className="border-b border-neutral-200/70 bg-white sticky top-0 z-30">
        <Navbar darkText={true} />
      </div>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-10 py-12 sm:py-16 space-y-12">
        <header className="max-w-2xl">
          <h1
            className="text-3xl sm:text-5xl font-extrabold text-[#0A3325] tracking-[-0.03em] leading-tight"
            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            Returns &amp; Refunds
          </h1>
          <p className="text-sm sm:text-base text-neutral-600 mt-3 leading-relaxed max-w-prose">
            Every product listing on GROVE clearly states its return window and eligible options before checkout, so there are no surprises after delivery.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/account/orders"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A3325] hover:bg-[#07261B] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Start a return from My Orders</span>
            </Link>
            <Link
              to="/account/support"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-neutral-200 hover:border-neutral-300 text-neutral-800 text-xs sm:text-sm font-semibold"
            >
              <span>Help Center &amp; Support</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        {/* Return Sequence */}
        <section aria-labelledby="how-returns-work" className="space-y-4">
          <h2 id="how-returns-work" className="text-xl font-bold text-neutral-900">
            How a return works
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {RETURN_STEPS.map((item) => (
              <div key={item.step} className="bg-white rounded-2xl border border-neutral-200/80 p-5 space-y-2">
                <span className="text-xs font-bold text-[#2C694E]">{item.step}</span>
                <h3 className="text-sm font-bold text-neutral-900">{item.title}</h3>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Policy Types */}
        <section className="bg-white rounded-2xl border border-neutral-200/80 p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0A3325]" />
            <h2 className="text-lg font-bold text-neutral-900">Return policy types across GROVE</h2>
          </div>

          <div className="divide-y divide-neutral-100 text-sm">
            <div className="py-3.5 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-[#2C694E] mt-0.5 shrink-0" />
              <div>
                <p className="font-bold text-neutral-900">Return &amp; Refund</p>
                <p className="text-xs text-neutral-600 mt-0.5">
                  Full refund to your original payment method once the returned item passes inspection.
                </p>
              </div>
            </div>
            <div className="py-3.5 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-[#2C694E] mt-0.5 shrink-0" />
              <div>
                <p className="font-bold text-neutral-900">Replacement Only</p>
                <p className="text-xs text-neutral-600 mt-0.5">
                  Free replacement unit shipped by the dealer for eligible size, fit, or functional issues.
                </p>
              </div>
            </div>
            <div className="py-3.5 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-[#2C694E] mt-0.5 shrink-0" />
              <div>
                <p className="font-bold text-neutral-900">Damaged / Defective Item Only</p>
                <p className="text-xs text-neutral-600 mt-0.5">
                  Covers transit damage, defective hardware, wrong item delivered, or missing parts.
                </p>
              </div>
            </div>
            <div className="py-3.5 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-bold text-neutral-900">Final Sale (Non-Returnable)</p>
                <p className="text-xs text-neutral-600 mt-0.5">
                  Select consumables and custom-cut items marked non-returnable on the product page.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
