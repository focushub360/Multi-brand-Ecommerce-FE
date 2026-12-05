import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import Navbar from '../Navbar';
import Footer from '../Footer';

const LEGAL_LINKS = [
  { label: 'Privacy Policy', path: '/privacy-policy' },
  { label: 'Terms & Conditions', path: '/terms-and-conditions' },
  { label: 'B2B Terms of Service', path: '/b2b-terms-of-service' },
  { label: 'Dealer Code of Conduct', path: '/dealer-code-of-conduct' }
];

function getSafeBackTarget(rawFrom) {
  if (typeof rawFrom !== 'string') return '';
  const trimmed = rawFrom.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  return '';
}

export default function LegalPageLayout({ title, subtitle, lastUpdated, badge, sections = [] }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const backTarget = getSafeBackTarget(location.state?.from || searchParams.get('from'));

  const handleBack = () => {
    if (backTarget) {
      navigate(backTarget);
      return;
    }
    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }
    navigate('/');
  };

  useEffect(() => {
    document.title = `${title} | GROVE Marketplace`;
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <div className="min-h-screen bg-[#F8FAF5] text-neutral-900 flex flex-col font-sans">
      <div className="border-b border-neutral-200/70 bg-white/85 backdrop-blur-xs sticky top-0 z-30">
        <Navbar darkText={true} />
      </div>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-200 text-xs font-bold text-neutral-700 hover:text-[#012D1D] hover:bg-neutral-50 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {LEGAL_LINKS.map((item) => {
              const active = location.pathname === item.path;
              const targetPath = backTarget
                ? `${item.path}?from=${encodeURIComponent(backTarget)}`
                : item.path;
              return (
                <Link
                  key={item.path}
                  to={targetPath}
                  state={backTarget ? { from: backTarget } : undefined}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#012D1D] text-white'
                      : 'bg-white border border-neutral-200 text-neutral-600 hover:text-[#012D1D] hover:bg-neutral-50'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <article className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden">
          <header className="bg-[#012D1D] text-white p-6 sm:p-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#AEEECB] text-[11px] font-bold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{badge || 'GROVE Legal & Compliance'}</span>
            </div>
            <h1
              className="text-2xl sm:text-4xl font-extrabold tracking-tight"
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-neutral-300 mt-2 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            )}
            {lastUpdated && (
              <p className="text-[11px] font-mono text-[#AEEECB] mt-4">
                Last Updated: {lastUpdated}
              </p>
            )}
          </header>

          <div className="p-6 sm:p-10 space-y-8">
            {sections.map((section, idx) => (
              <section key={section.heading} className="space-y-2.5 pb-6 border-b border-neutral-100 last:border-b-0 last:pb-0">
                <h2 className="text-base sm:text-lg font-extrabold text-[#081C15] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#2C694E] shrink-0" />
                  <span>{idx + 1}. {section.heading}</span>
                </h2>
                {section.paragraphs?.map((p, pIdx) => (
                  <p key={pIdx} className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                    {p}
                  </p>
                ))}
                {section.bullets?.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                    {section.bullets.map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
