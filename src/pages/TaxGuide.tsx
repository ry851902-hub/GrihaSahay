import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { MythFlipCards } from '../components/MythFlipCards';
import { SampleReceiptInteractive } from '../components/SampleReceiptInteractive';
import { ScamCheckMini } from '../components/ScamCheckMini';
import { OFFICIAL_BBMP_PORTAL_URL } from '../config/surveyConfig';
import { useLanguage } from '../contexts/LanguageContext';

interface TaxGuideProps {
  onOpenPortalModal: () => void;
}

const GUIDE_BANNER_URL = '/src/assets/images/guide_neighbourhood_banner_1798573716397.jpg';

export function TaxGuide({ onOpenPortalModal }: TaxGuideProps) {
  const { t } = useLanguage();
  const [openStepIndex, setOpenStepIndex] = useState<number | null>(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapter, setActiveChapter] = useState('chapter-basics');
  const [bannerFailed, setBannerFailed] = useState(false);

  const chapters = [
    { id: 'chapter-basics', label: t.guide.chapterLabels.basics },
    { id: 'chapter-receipt', label: t.guide.chapterLabels.receipt },
    { id: 'chapter-steps', label: t.guide.chapterLabels.steps },
    { id: 'chapter-safety', label: t.guide.chapterLabels.safety },
    { id: 'chapter-faq', label: t.guide.chapterLabels.faq },
    { id: 'chapter-myths', label: t.guide.chapterLabels.myths },
  ];

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0);

      let current = 'chapter-basics';
      for (const ch of [
        'chapter-basics',
        'chapter-receipt',
        'chapter-steps',
        'chapter-safety',
        'chapter-faq',
        'chapter-myths',
      ]) {
        const el = document.getElementById(ch);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 180) {
            current = ch;
          }
        }
      }
      setActiveChapter(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const jumpToChapter = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveChapter(id);
    }
  };

  return (
    <div className="relative">
      {/* Hairline Reading Progress Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 right-0 top-16 z-30 h-[2.5px] bg-transparent"
      >
        <div
          className="h-full origin-left bg-[#1B6B50] transition-transform duration-100"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Editorial Banner Header with Bengaluru Neighbourhood Photography */}
        <header className="relative overflow-hidden rounded-xl border border-[#E5E2DC] bg-[#0F2744]">
          {!bannerFailed && (
            <img
              src={GUIDE_BANNER_URL}
              alt="Clean sunlit tree-lined residential street in Bengaluru"
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#0F2744]/60"
          />
          <div className="relative z-10 space-y-3 p-6 text-white sm:p-10">
            <p className="font-mono text-xs font-medium text-[#DCE5EE]">
              01 — 05 · {t.nav.guide}
            </p>
            <h1 className="font-display text-2xl font-bold leading-[1.18] tracking-[-0.02em] text-white sm:text-4xl">
              {t.guide.pageTitle}
            </h1>
            <p className="max-w-[62ch] text-[15px] leading-[1.68] text-[#E5E2DC] sm:text-base">
              {t.guide.pageSubtitle}
            </p>
          </div>
        </header>

        {/* Important Notice */}
        <div
          role="note"
          className="rounded-xl border border-[#D1CCC2] bg-[#FFFFFF] p-4 text-sm text-[#3C4149] sm:p-5"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0F2744]" aria-hidden="true" />
            <div>
              <p className="font-display font-semibold text-[#1C1F24]">
                {t.guide.disclaimerBoxTitle}
              </p>
              <p className="mt-1 leading-relaxed text-[#4E545E]">{t.guide.disclaimerBoxText}</p>
            </div>
          </div>
        </div>

        {/* Sticky Chapter Jump Rail */}
        <nav
          aria-label="Guide chapters"
          className="sticky top-[68px] z-20 flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-1.5 shadow-[0_6px_16px_-12px_rgba(15,39,68,0.18)]"
        >
          {chapters.map((ch) => {
            const isActive = activeChapter === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToChapter(ch.id)}
                data-testid={`chapter-nav-${ch.id}`}
                className={`swiss-tap shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] sm:text-[13px] ${
                  isActive
                    ? 'bg-[#0F2744] text-white'
                    : 'text-[#4E545E] hover:bg-[#F3F1EC] hover:text-[#1C1F24]'
                }`}
              >
                {ch.label}
              </button>
            );
          })}
        </nav>

        {/* MODULE 01 */}
        <section
          id="chapter-basics"
          className="civic-card scroll-mt-32 grid grid-cols-1 gap-6 p-6 sm:p-8 md:grid-cols-12 md:gap-8"
        >
          <div className="md:col-span-2">
            <span className="font-sans text-3xl font-semibold leading-none tracking-[-0.02em] text-[#0F2744] tabular-nums sm:text-4xl">
              01
            </span>
          </div>
          <div className="space-y-4 md:col-span-10">
            <h2 className="font-display text-xl font-bold tracking-[-0.015em] text-[#1C1F24] sm:text-2xl">
              {t.guide.module1Title}
            </h2>
            <p className="max-w-[65ch] text-[15px] leading-[1.68] text-[#4E545E] sm:text-base">{t.guide.module1Body}</p>
            <ul className="divide-y divide-[#F1EFEA] border-t border-[#F1EFEA] text-sm text-[#3C4149] sm:text-base">
              {t.guide.module1Points.map((point) => (
                <li key={point} className="flex items-start gap-3 py-3">
                  <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF2F6] text-[#0F2744]">
                    <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                  <span className="leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* MODULE 02 + Clickable Sample Receipt */}
        <section
          id="chapter-receipt"
          className="civic-card scroll-mt-32 grid grid-cols-1 gap-6 p-6 sm:p-8 md:grid-cols-12 md:gap-8"
        >
          <div className="md:col-span-2">
            <span className="font-sans text-3xl font-semibold leading-none tracking-[-0.02em] text-[#0F2744] tabular-nums sm:text-4xl">
              02
            </span>
          </div>
          <div className="space-y-5 md:col-span-10">
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold tracking-[-0.015em] text-[#1C1F24] sm:text-2xl">
                {t.guide.module2Title}
              </h2>
              <p className="max-w-[65ch] text-[15px] leading-[1.68] text-[#4E545E] sm:text-base">{t.guide.module2Body}</p>
              <ul className="divide-y divide-[#F1EFEA] border-t border-[#F1EFEA] text-sm text-[#3C4149] sm:text-base">
                {t.guide.module2Checklist.map((item) => (
                  <li key={item} className="flex items-start gap-3 py-3">
                    <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF2F6] text-[#0F2744]">
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
              <p className="text-sm leading-relaxed text-[#6B727C]">{t.guide.module2Note}</p>
            </div>

            <SampleReceiptInteractive />
          </div>
        </section>

        {/* MODULE 03 — Expandable Step Cards */}
        <section
          id="chapter-steps"
          className="civic-card scroll-mt-32 grid grid-cols-1 gap-6 p-6 sm:p-8 md:grid-cols-12 md:gap-8"
        >
          <div className="md:col-span-2">
            <span className="font-sans text-3xl font-semibold leading-none tracking-[-0.02em] text-[#0F2744] tabular-nums sm:text-4xl">
              03
            </span>
          </div>
          <div className="space-y-5 md:col-span-10">
            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold tracking-[-0.015em] text-[#1C1F24] sm:text-2xl">
                {t.guide.module3Title}
              </h2>
              <p className="max-w-[65ch] text-[15px] leading-[1.68] text-[#4E545E] sm:text-base">{t.guide.module3Body}</p>
            </div>

            <ol className="space-y-2.5">
              {t.guide.module3Steps.map((s, idx) => {
                const isOpen = openStepIndex === idx;
                const panelId = `guide-step-panel-${idx}`;
                const buttonId = `guide-step-btn-${idx}`;
                return (
                  <li
                    key={s.step}
                    className={`overflow-hidden rounded-xl border transition-colors ${
                      isOpen
                        ? 'border-[#C5D0DC] bg-[#EEF2F6]/45 shadow-xs'
                        : 'border-[#E5E2DC] bg-[#FFFFFF] hover:border-[#D1CCC2]'
                    }`}
                  >
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      data-testid={`guide-step-btn-${idx}`}
                      onClick={() => setOpenStepIndex(isOpen ? null : idx)}
                      className="swiss-tap flex min-h-[68px] w-full items-center justify-between gap-4 p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F2744] sm:p-5"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <span
                          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-sans text-sm font-semibold tabular-nums transition-colors ${
                            isOpen
                              ? 'bg-[#0F2744] text-white'
                              : 'bg-[#F1EFEA] text-[#4E545E]'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-medium text-[#6B727C]">{s.step}</p>
                          <h3 className="font-display text-base font-semibold leading-snug text-[#1C1F24] sm:text-[17px]">
                            {s.title}
                          </h3>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="hidden text-xs font-medium text-[#6B727C] sm:inline">
                          {isOpen ? t.guide.collapseStepHint : t.guide.expandStepHint}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#6B727C] transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#0F2744]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    </button>

                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className="animate-fade-up border-t border-[#DCE5EE] px-4 pb-5 pt-4 sm:pl-[4.75rem] sm:pr-5"
                      >
                        <p className="text-sm leading-relaxed text-[#3C4149] sm:text-base">
                          {s.detail}
                        </p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>

            {/* Official BBMP Tax Portal Redirect Banner */}
            <div className="rounded-xl border border-[#0F2744] bg-[#0F2744] p-6 text-white sm:p-7">
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#C5D0DC]">
                  {t.common.officialPortalBadge}
                </p>
                <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
                  {t.guide.portalCardTitle}
                </h3>
                <p className="text-sm leading-relaxed text-[#DCE5EE] sm:text-base">
                  {t.guide.portalCardText}
                </p>
                <p className="break-all rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 font-mono text-xs text-white sm:text-sm">
                  {t.guide.portalCardUrlLabel}: {OFFICIAL_BBMP_PORTAL_URL}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onOpenPortalModal}
                    className="swiss-tap inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#FFFFFF] px-6 py-3 text-sm font-semibold text-[#0B1E36] shadow-sm transition-colors hover:bg-[#EEF2F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:text-[15px]"
                  >
                    <span>{t.guide.portalCardCta}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 04 + Interactive Safety Spot-Check Quiz */}
        <section
          id="chapter-safety"
          className="civic-card scroll-mt-32 grid grid-cols-1 gap-6 p-6 sm:p-8 md:grid-cols-12 md:gap-8"
        >
          <div className="md:col-span-2">
            <span className="font-sans text-3xl font-semibold leading-none tracking-[-0.02em] text-[#1B6B50] tabular-nums sm:text-4xl">
              04
            </span>
          </div>
          <div className="space-y-5 md:col-span-10">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#1B6B50]" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold tracking-[-0.015em] text-[#1C1F24] sm:text-2xl">
                {t.guide.module4Title}
              </h2>
            </div>
            <ul className="divide-y divide-[#F1EFEA] border-t border-[#F1EFEA] text-sm text-[#3C4149] sm:text-base">
              {t.guide.module4Tips.map((tip) => (
                <li key={tip} className="flex items-start gap-3 py-3">
                  <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EDF6F2] text-[#1B6B50]">
                    <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                  <span className="leading-relaxed">{tip}</span>
                </li>
              ))}
            </ul>

            <ScamCheckMini />
          </div>
        </section>

        {/* MODULE 05: FAQ Accordion */}
        <section
          id="chapter-faq"
          className="civic-card scroll-mt-32 grid grid-cols-1 gap-6 p-6 sm:p-8 md:grid-cols-12 md:gap-8"
        >
          <div className="md:col-span-2">
            <span className="font-sans text-3xl font-semibold leading-none tracking-[-0.02em] text-[#0F2744] tabular-nums sm:text-4xl">
              05
            </span>
          </div>
          <div className="space-y-4 md:col-span-10">
            <h2 className="font-display text-xl font-bold tracking-[-0.015em] text-[#1C1F24] sm:text-2xl">
              {t.guide.module5Title}
            </h2>
            <div className="divide-y divide-[#E5E2DC]">
              {t.guide.faqs.map((faq, index) => {
                const isOpen = openFaqIndex === index;
                const panelId = `faq-panel-${index}`;
                const buttonId = `faq-button-${index}`;
                return (
                  <div key={faq.question}>
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                        className="swiss-tap flex min-h-[54px] w-full items-center justify-between gap-4 py-4 text-left font-display text-base font-semibold text-[#1C1F24] transition-colors hover:text-[#0F2744] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F2744]"
                      >
                        <span className="leading-snug">{faq.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#6B727C] transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#0F2744]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className="animate-fade-up max-w-[65ch] pb-5 text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]"
                      >
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Myth vs. Reality 3D Flip Cards */}
        <MythFlipCards />

        {/* Bottom CTA Band */}
        <section className="flex flex-col gap-5 rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-[#1C1F24] sm:text-2xl">
              {t.guide.nextCtaTitle}
            </h2>
            <p className="text-sm leading-relaxed text-[#4E545E] sm:text-base">
              {t.guide.nextCtaText}
            </p>
          </div>
          <Link
            to="/survey/after"
            className="civic-btn-emerald inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 px-6 py-3 text-sm font-semibold sm:text-base"
          >
            <span>{t.guide.nextCtaButton}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}
