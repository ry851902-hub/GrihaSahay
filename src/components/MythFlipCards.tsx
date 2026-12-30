import { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCw } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function MythFlipCards() {
  const { t } = useLanguage();
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});

  const toggleCard = (index: number) => {
    setFlippedMap((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <section
      id="chapter-myths"
      aria-labelledby="myths-section-title"
      className="civic-card scroll-mt-32 p-6 sm:p-8"
    >
      <div className="mb-6 flex flex-col gap-2 border-b border-[#E5E2DC] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="swiss-eyebrow text-[#0F2744]">
            {t.guide.mythBadge} · {t.guide.realityBadge}
          </p>
          <h2
            id="myths-section-title"
            className="font-display text-2xl font-bold tracking-tight text-[#1C1F24]"
          >
            {t.guide.mythsTitle}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-[#6B727C] sm:text-base">
            {t.guide.mythsSubtitle}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 self-start text-xs font-medium text-[#6B727C] sm:self-auto">
          <RotateCw className="h-3.5 w-3.5 text-[#0F2744]" aria-hidden="true" />
          <span>{t.guide.tapToFlip}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {t.guide.myths.map((item, idx) => {
          const isFlipped = Boolean(flippedMap[idx]);
          return (
            <button
              key={item.myth}
              type="button"
              onClick={() => toggleCard(idx)}
              aria-pressed={isFlipped}
              data-flipped={isFlipped ? 'true' : 'false'}
              data-testid={`myth-card-${idx}`}
              className="flip-card swiss-tap group block w-full cursor-pointer rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2"
            >
              <div className="flip-card-inner min-h-[202px]">
                {/* FRONT — MYTH */}
                <div className="flip-card-face flex flex-col justify-between rounded-xl border border-[#E6C3C0] bg-[#FCF9F8] p-5 transition-colors group-hover:border-[#D1CCC2]">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8E2F28]">
                        <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{t.guide.mythBadge}</span>
                      </span>
                      <span className="font-sans text-xs font-semibold text-[#8A857C] tabular-nums">
                        0{idx + 1}
                      </span>
                    </div>
                    <p className="font-display text-base font-semibold leading-snug text-[#1C1F24] sm:text-[17px]">
                      {item.myth}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#E6C3C0]/70 pt-3 text-xs font-medium text-[#6B727C]">
                    <span className="group-hover:text-[#0F2744]">{t.guide.tapToFlip}</span>
                    <RotateCw
                      className="h-3.5 w-3.5 shrink-0 text-[#8A857C] transition-transform duration-300 group-hover:rotate-45 group-hover:text-[#0F2744]"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* BACK — REALITY */}
                <div className="flip-card-face flip-card-back flex flex-col justify-between rounded-xl border border-[#0F2744] bg-[#0F2744] p-5 text-white">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#98C4B4]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{t.guide.realityBadge}</span>
                      </span>
                      <span className="font-sans text-xs font-semibold text-white/55 tabular-nums">
                        0{idx + 1}
                      </span>
                    </div>
                    <p className="text-sm leading-[1.65] text-[#F1EFEA] sm:text-[15px]">
                      {item.reality}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-3 text-xs font-medium text-[#D1CCC2]">
                    <span>{t.guide.tapToFlip}</span>
                    <RotateCw className="h-3.5 w-3.5 shrink-0 text-[#98C4B4]" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
