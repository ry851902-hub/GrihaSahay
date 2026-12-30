import { ArrowUpRight, Flag, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

interface PrivacyPolicyProps {
  onOpenPortalModal: () => void;
}

export function PrivacyPolicy({ onOpenPortalModal }: PrivacyPolicyProps) {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <header className="space-y-3 border-b border-[#E5E2DC] pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2744]">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.privacy.lastUpdated}</span>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24] sm:text-[2rem]">
          {t.privacy.pageTitle}
        </h1>
        <p className="max-w-[62ch] text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]">
          {t.privacy.pageSubtitle}
        </p>
      </header>

      <div className="space-y-5">
        {t.privacy.sections.map((section, idx) => (
          <section key={section.title} className="civic-card space-y-3 p-6 sm:p-7">
            <div className="flex items-baseline gap-3">
              <span className="font-sans text-xs font-semibold text-[#0F2744] tabular-nums">
                0{idx + 1}
              </span>
              <h2 className="font-display text-lg font-semibold text-[#1C1F24] sm:text-xl">
                {section.title}
              </h2>
            </div>
            <p className="max-w-[65ch] text-sm leading-[1.68] text-[#3C4149] sm:text-[15px]">
              {section.body}
            </p>
            <ul className="space-y-2 border-t border-[#E5E2DC] pt-3 text-sm leading-relaxed text-[#4E545E]">
              {section.bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F2744]"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className="flex flex-col gap-3 rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onOpenPortalModal}
          className="civic-btn-emerald inline-flex min-h-[46px] items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] focus-visible:ring-offset-2"
        >
          <span>{t.privacy.portalCta}</span>
          <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>

        <Link
          to="/report"
          className="swiss-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-2 px-5 py-3 text-sm font-semibold"
        >
          <Flag className="h-4 w-4 shrink-0 text-[#4E545E]" aria-hidden="true" />
          <span>{t.privacy.reportCta}</span>
        </Link>
      </section>
    </div>
  );
}
