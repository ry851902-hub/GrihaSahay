import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function ScamCheckMini() {
  const { t } = useLanguage();
  const { scenarios } = t.guide.scamCheck;

  const [index, setIndex] = useState(0);
  const [selectedSafe, setSelectedSafe] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);

  const current = scenarios[index];
  const answered = selectedSafe !== null;
  const isCorrect = answered && current && selectedSafe === current.isSafe;

  const handleAnswer = (guessSafe: boolean) => {
    if (answered || !current) return;
    setSelectedSafe(guessSafe);
    if (guessSafe === current.isSafe) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (index + 1 >= scenarios.length) {
      setCompleted(true);
    } else {
      setIndex((prev) => prev + 1);
      setSelectedSafe(null);
    }
  };

  const handleReset = () => {
    setIndex(0);
    setSelectedSafe(null);
    setScore(0);
    setCompleted(false);
  };

  return (
    <div
      data-testid="scam-check-quiz"
      className="rounded-xl border border-[#E5E2DC] bg-[#F5F3EE] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E2DC]">
        <div>
          <h3 className="font-display text-base font-semibold text-[#1C1F24] sm:text-lg">
            {t.guide.scamCheck.title}
          </h3>
          <p className="mt-0.5 text-xs text-[#6B727C] sm:text-sm">
            {t.guide.scamCheck.subtitle}
          </p>
        </div>
        <span className="font-sans text-xs font-semibold text-[#0F2744] tabular-nums">
          {t.guide.scamCheck.scorePrefix}: {score}/{scenarios.length}
        </span>
      </div>

      {completed ? (
        <div className="animate-fade-up flex flex-col items-center justify-center gap-4 py-6 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#EDF6F2] text-[#1B6B50]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-display text-lg font-semibold text-[#1C1F24]">
              {t.guide.scamCheck.scorePrefix}: {score} / {scenarios.length}
            </p>
            <p className="text-sm text-[#4E545E]">{t.guide.scamCheck.correctBadge}</p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="swiss-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-5 py-2 text-sm font-semibold"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.guide.scamCheck.resetLabel}</span>
          </button>
        </div>
      ) : (
        current && (
          <div key={index} className="animate-slide-next mt-4 space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#6B727C]">
              <span className="font-sans font-semibold tabular-nums">
                0{index + 1} / 0{scenarios.length}
              </span>
              <div className="flex gap-1.5">
                {scenarios.map((_, sIdx) => (
                  <span
                    key={sIdx}
                    aria-hidden="true"
                    className={`h-1.5 w-6 rounded-full transition-colors ${
                      sIdx < index
                        ? 'bg-[#1B6B50]'
                        : sIdx === index
                          ? 'bg-[#0F2744]'
                          : 'bg-[#D1CCC2]'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-4 text-sm font-medium leading-relaxed text-[#1C1F24] shadow-xs sm:text-[15px]">
              {current.message}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={answered}
                onClick={() => handleAnswer(true)}
                data-testid="scam-check-safe-btn"
                className={`swiss-tap flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all disabled:cursor-default ${
                  answered && selectedSafe === true
                    ? current.isSafe
                      ? 'border-[#1B6B50] bg-[#EDF6F2] text-[#134936]'
                      : 'border-[#A63A32] bg-[#FBF2F1] text-[#7A2721]'
                    : 'border-[#D1CCC2] bg-white text-[#1C1F24] hover:border-[#1B6B50] hover:bg-[#EDF6F2]/60 hover:text-[#134936]'
                }`}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.guide.scamCheck.safeLabel}</span>
              </button>

              <button
                type="button"
                disabled={answered}
                onClick={() => handleAnswer(false)}
                data-testid="scam-check-scam-btn"
                className={`swiss-tap flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all disabled:cursor-default ${
                  answered && selectedSafe === false
                    ? !current.isSafe
                      ? 'border-[#1B6B50] bg-[#EDF6F2] text-[#134936]'
                      : 'border-[#A63A32] bg-[#FBF2F1] text-[#7A2721]'
                    : 'border-[#D1CCC2] bg-white text-[#1C1F24] hover:border-[#A63A32] hover:bg-[#FBF2F1]/60 hover:text-[#7A2721]'
                }`}
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.guide.scamCheck.scamLabel}</span>
              </button>
            </div>

            {answered && (
              <div
                data-testid="scam-check-feedback"
                className={`animate-fade-up flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                  isCorrect
                    ? 'border-[#C2DDD3] bg-[#EDF6F2] text-[#134936]'
                    : 'border-[#E6C3C0] bg-[#FBF2F1] text-[#7A2721]'
                }`}
              >
                <div className="flex items-start gap-2.5 text-sm">
                  {isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B6B50]" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A63A32]" aria-hidden="true" />
                  )}
                  <div>
                    <p className="font-display font-semibold">
                      {isCorrect ? t.guide.scamCheck.correctBadge : t.guide.scamCheck.incorrectBadge}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed opacity-90 sm:text-sm">
                      {current.explanation}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="swiss-tap inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1C1F24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2744] sm:text-sm"
                >
                  <span>{t.guide.scamCheck.nextLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
