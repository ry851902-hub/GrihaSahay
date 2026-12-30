import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AnimatedSuccessCheck } from '../components/AnimatedSuccessCheck';
import {
  FIELD_LIMITS,
  MOST_HELPFUL_FEATURE_OPTIONS,
  RATING_OPTIONS,
  WILL_USE_PORTAL_OPTIONS,
  YES_NO_OPTIONS,
  YES_SOMEWHAT_NO_OPTIONS,
  computeAfterAwarenessScore,
} from '../config/surveyConfig';
import { useLanguage } from '../contexts/LanguageContext';
import { isFirebaseConfigured } from '../firebase/firebase';
import {
  getFriendlyFirestoreErrorMessage,
  submitAfterSurvey,
} from '../services/surveyService';
import type {
  MostHelpfulFeature,
  RatingScale,
  WillUseOfficialPortal,
  YesNo,
  YesSomewhatNo,
} from '../types/models';

const SESSION_KEY = 'tax_sahay_after_submitted';
const TOTAL_REQUIRED = 6;
const FINAL_STEP_INDEX = 6; // 0..5 = Q1..Q6, 6 = Optional Ward + Submit

interface FormDraft {
  wardOrArea: string;
  understandsHouseTaxNow: YesSomewhatNo | null;
  knowsOfficialPortalNow: YesNo | null;
  willUseOfficialPortal: WillUseOfficialPortal | null;
  confidenceLevelAfter: RatingScale | null;
  knowsRequiredDocumentsNow: YesSomewhatNo | null;
  mostHelpfulFeature: MostHelpfulFeature | null;
}

const INITIAL_DRAFT: FormDraft = {
  wardOrArea: '',
  understandsHouseTaxNow: null,
  knowsOfficialPortalNow: null,
  willUseOfficialPortal: null,
  confidenceLevelAfter: null,
  knowsRequiredDocumentsNow: null,
  mostHelpfulFeature: null,
};

function hasSessionSubmission(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function AfterSurvey() {
  const { language, t } = useLanguage();
  const [draft, setDraft] = useState<FormDraft>(INITIAL_DRAFT);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);
  const [alreadyInSession, setAlreadyInSession] = useState<boolean>(hasSessionSubmission);
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const answeredFlags = useMemo(
    () => [
      Boolean(draft.understandsHouseTaxNow),
      Boolean(draft.knowsOfficialPortalNow),
      Boolean(draft.willUseOfficialPortal),
      Boolean(draft.confidenceLevelAfter),
      Boolean(draft.knowsRequiredDocumentsNow),
      Boolean(draft.mostHelpfulFeature),
    ],
    [draft]
  );

  const answeredCount = answeredFlags.filter(Boolean).length;
  const progressPct = Math.round((answeredCount / TOTAL_REQUIRED) * 100);

  const goToStep = (target: number) => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    const clamped = Math.max(0, Math.min(FINAL_STEP_INDEX, target));
    setDirection(clamped >= step ? 'next' : 'prev');
    setStep(clamped);
    setStepError(null);
  };

  const selectAndAdvance = <K extends keyof FormDraft>(
    key: K,
    value: FormDraft[K],
    currentStepIndex: number
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setStepError(null);
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
    }
    advanceTimerRef.current = window.setTimeout(() => {
      setDirection('next');
      setStep((prev) => (prev === currentStepIndex ? Math.min(FINAL_STEP_INDEX, prev + 1) : prev));
      advanceTimerRef.current = null;
    }, 300);
  };

  const handleNext = () => {
    if (step < TOTAL_REQUIRED && !answeredFlags[step]) {
      setStepError(t.afterSurvey.validationMissing);
      return;
    }
    goToStep(step + 1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const firstMissing = answeredFlags.findIndex((ok) => !ok);
    if (firstMissing !== -1) {
      goToStep(firstMissing);
      setStepError(t.afterSurvey.validationMissing);
      return;
    }

    const answers = {
      understandsHouseTaxNow: draft.understandsHouseTaxNow!,
      knowsOfficialPortalNow: draft.knowsOfficialPortalNow!,
      willUseOfficialPortal: draft.willUseOfficialPortal!,
      confidenceLevelAfter: draft.confidenceLevelAfter!,
      knowsRequiredDocumentsNow: draft.knowsRequiredDocumentsNow!,
      mostHelpfulFeature: draft.mostHelpfulFeature!,
    };

    setSubmitting(true);
    try {
      await submitAfterSurvey({
        language,
        wardOrArea: draft.wardOrArea,
        answers,
      });

      const score = computeAfterAwarenessScore(answers);
      setSubmittedScore(score);
      setAlreadyInSession(true);
      try {
        window.sessionStorage.setItem(SESSION_KEY, 'true');
      } catch {
        // Ignore sessionStorage restrictions
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        getFriendlyFirestoreErrorMessage(
          err,
          'Could not save your survey response. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartAnother = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setDraft(INITIAL_DRAFT);
    setStep(0);
    setDirection('next');
    setStepError(null);
    setSubmitError(null);
    setSubmittedScore(null);
    setAlreadyInSession(false);
  };

  if (submittedScore !== null) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="civic-card animate-slide-next rounded-xl p-8 text-center sm:p-12">
          <AnimatedSuccessCheck />
          <p className="swiss-eyebrow mt-5 text-[#1B6B50]">{t.afterSurvey.badge}</p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1C1F24] sm:text-3xl">
            {t.afterSurvey.successTitle}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4E545E]">
            {t.afterSurvey.successText}
          </p>

          <div className="mx-auto mt-7 max-w-xs rounded-xl border border-[#C2DDD3] bg-[#EDF6F2]/80 p-6">
            <p className="swiss-eyebrow text-[#134936]">{t.afterSurvey.successScoreLabel}</p>
            <p className="mt-2 font-sans text-4xl font-semibold text-[#1B6B50] tabular-nums">
              {submittedScore}
              <span className="ml-1 text-base font-normal text-[#6B727C]">/ 100</span>
            </p>
          </div>

          <p className="mt-4 font-mono text-xs text-[#6B727C]">{t.afterSurvey.successRecordNote}</p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/feedback"
              className="civic-btn-emerald inline-flex min-h-[48px] items-center justify-center gap-2 px-6 py-3 text-sm font-semibold"
            >
              <span>{t.afterSurvey.successNextCta}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleStartAnother}
              className="swiss-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-2 px-5 py-3 text-sm font-semibold"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.afterSurvey.submitAnotherResident}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const slideClass = direction === 'next' ? 'animate-slide-next' : 'animate-slide-prev';
  const displayStepNum = Math.min(step + 1, TOTAL_REQUIRED);

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <header className="space-y-2 pb-1">
        <p className="swiss-eyebrow text-[#1B6B50]">{t.afterSurvey.badge}</p>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24] sm:text-[2rem]">
          {t.afterSurvey.pageTitle}
        </h1>
        <p className="max-w-[60ch] text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]">
          {t.afterSurvey.pageSubtitle}
        </p>
      </header>

      {!isFirebaseConfigured && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#E5D2AF] bg-[#FAF4E8] p-4 text-sm text-[#5C3A0E]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8C5A16]" aria-hidden="true" />
          <p className="leading-relaxed">{t.disclaimer.firebaseUnconfiguredText}</p>
        </div>
      )}

      {alreadyInSession && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#C2DDD3] bg-[#EDF6F2]/80 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="font-semibold text-[#1C1F24]">{t.afterSurvey.alreadySubmittedTitle}</p>
            <p className="leading-relaxed text-[#4E545E]">{t.afterSurvey.alreadySubmittedText}</p>
          </div>
          <button
            type="button"
            onClick={handleStartAnother}
            className="swiss-btn-secondary inline-flex min-h-[40px] shrink-0 items-center justify-center px-4 py-2 text-xs font-semibold sm:text-sm"
          >
            {t.afterSurvey.submitAnotherResident}
          </button>
        </div>
      )}

      {/* Top Interactive Progress Bar (Typeform Style) */}
      <div className="civic-card space-y-3 rounded-xl p-4 sm:p-5">
        <div className="flex items-center justify-between font-sans text-xs font-medium text-[#1C1F24]">
          <span className="tabular-nums">
            {step < TOTAL_REQUIRED
              ? `${t.common.stepOf} ${displayStepNum} / ${TOTAL_REQUIRED}`
              : `${TOTAL_REQUIRED} / ${TOTAL_REQUIRED} · ${t.common.optional}`}
          </span>
          <span className="font-semibold text-[#1B6B50] tabular-nums">{progressPct}%</span>
        </div>

        <div
          className="h-2 w-full overflow-hidden rounded-full bg-[#E5E2DC]"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-[#1B6B50] transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Clickable numbered step indicators */}
        <div className="flex items-center gap-2 pt-1" aria-label="Survey steps">
          {answeredFlags.map((done, idx) => {
            const isCurrent = step === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => goToStep(idx)}
                aria-label={`${t.common.stepOf} ${idx + 1}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`swiss-tap flex h-8 flex-1 items-center justify-center rounded-xl border font-mono text-xs font-semibold tabular-nums ${
                  isCurrent
                    ? 'border-[#1B6B50] bg-[#1B6B50] text-white shadow-sm shadow-[#1B6B50]/25'
                    : done
                      ? 'border-[#C2DDD3] bg-[#EDF6F2] text-[#1B6B50] hover:border-[#98C4B4]'
                      : 'border-[#E5E2DC] bg-[#F5F3EE] text-[#6B727C] hover:border-[#D1CCC2] hover:bg-white hover:text-[#1C1F24]'
                }`}
              >
                {done && !isCurrent ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  idx + 1
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* One-Question-at-a-Time Card Deck */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="civic-card overflow-hidden rounded-xl"
      >
        <div key={step} className={`${slideClass} min-h-[340px] p-6 sm:p-8`}>
          {submitError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-[#E6C3C0] bg-[#FBF2F1] p-4 text-sm text-[#7A2721]"
            >
              <p className="font-semibold">{t.common.submitErrorTitle}</p>
              <p className="mt-1 leading-relaxed">{submitError}</p>
            </div>
          )}

          {/* Q1 */}
          {step === 0 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#1B6B50] tabular-nums sm:text-3xl">
                  01
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.afterSurvey.q1.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="space-y-3">
                {YES_SOMEWHAT_NO_OPTIONS.map((opt) => {
                  const selected = draft.understandsHouseTaxNow === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectAndAdvance('understandsHouseTaxNow', opt, 0)}
                      className={`swiss-tap flex min-h-[58px] w-full items-center justify-between gap-4 rounded-xl border px-5 py-3.5 text-left text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] ${
                        selected
                          ? 'border-[#1B6B50] bg-[#EDF6F2] font-semibold text-[#134936] shadow-sm ring-1 ring-[#1B6B50]/30'
                          : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      <span className="leading-snug">{t.afterSurvey.yesSomewhatNo[opt]}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'animate-check-pop border-[#1B6B50] bg-[#1B6B50] text-white'
                            : 'border-[#D1CCC2] bg-[#F5F3EE]'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Q2 */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#1B6B50] tabular-nums sm:text-3xl">
                  02
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.afterSurvey.q2.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {YES_NO_OPTIONS.map((opt) => {
                  const selected = draft.knowsOfficialPortalNow === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectAndAdvance('knowsOfficialPortalNow', opt, 1)}
                      className={`swiss-tap flex min-h-[72px] w-full items-center justify-between gap-4 rounded-xl border px-5 py-4 text-left text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] ${
                        selected
                          ? 'border-[#1B6B50] bg-[#EDF6F2] font-semibold text-[#134936] shadow-sm ring-1 ring-[#1B6B50]/30'
                          : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      <span className="leading-snug">{t.afterSurvey.yesNo[opt]}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'animate-check-pop border-[#1B6B50] bg-[#1B6B50] text-white'
                            : 'border-[#D1CCC2] bg-[#F5F3EE]'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Q3 */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#1B6B50] tabular-nums sm:text-3xl">
                  03
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.afterSurvey.q3.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="space-y-3">
                {WILL_USE_PORTAL_OPTIONS.map((opt) => {
                  const selected = draft.willUseOfficialPortal === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectAndAdvance('willUseOfficialPortal', opt, 2)}
                      className={`swiss-tap flex min-h-[58px] w-full items-center justify-between gap-4 rounded-xl border px-5 py-3.5 text-left text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] ${
                        selected
                          ? 'border-[#1B6B50] bg-[#EDF6F2] font-semibold text-[#134936] shadow-sm ring-1 ring-[#1B6B50]/30'
                          : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      <span className="leading-snug">{t.afterSurvey.willUseOptions[opt]}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'animate-check-pop border-[#1B6B50] bg-[#1B6B50] text-white'
                            : 'border-[#D1CCC2] bg-[#F5F3EE]'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Q4: Confidence Scale 1-5 */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#1B6B50] tabular-nums sm:text-3xl">
                  04
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.afterSurvey.q4.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-5 gap-2.5">
                  {RATING_OPTIONS.map((num) => {
                    const selected = draft.confidenceLevelAfter === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => selectAndAdvance('confidenceLevelAfter', num, 3)}
                        className={`swiss-tap relative flex min-h-[72px] flex-col items-center justify-center rounded-xl border font-sans text-xl font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] ${
                          selected
                            ? 'border-[#1B6B50] bg-[#1B6B50] text-white'
                            : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                        }`}
                      >
                        <span>{num}</span>
                        {selected && (
                          <span className="animate-check-pop absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[#1B6B50]">
                            <Check className="h-2.5 w-2.5" aria-hidden="true" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-between text-xs font-medium text-[#6B727C]">
                  <span>{t.afterSurvey.q4Low}</span>
                  <span>{t.afterSurvey.q4High}</span>
                </div>
              </div>
            </div>
          )}

          {/* Q5 */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#1B6B50] tabular-nums sm:text-3xl">
                  05
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.afterSurvey.q5.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="space-y-3">
                {YES_SOMEWHAT_NO_OPTIONS.map((opt) => {
                  const selected = draft.knowsRequiredDocumentsNow === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectAndAdvance('knowsRequiredDocumentsNow', opt, 4)}
                      className={`swiss-tap flex min-h-[58px] w-full items-center justify-between gap-4 rounded-xl border px-5 py-3.5 text-left text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] ${
                        selected
                          ? 'border-[#1B6B50] bg-[#EDF6F2] font-semibold text-[#134936] shadow-sm ring-1 ring-[#1B6B50]/30'
                          : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      <span className="leading-snug">{t.afterSurvey.yesSomewhatNo[opt]}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'animate-check-pop border-[#1B6B50] bg-[#1B6B50] text-white'
                            : 'border-[#D1CCC2] bg-[#F5F3EE]'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Q6 */}
          {step === 5 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#1B6B50] tabular-nums sm:text-3xl">
                  06
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.afterSurvey.q6.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="space-y-2.5">
                {MOST_HELPFUL_FEATURE_OPTIONS.map((opt) => {
                  const selected = draft.mostHelpfulFeature === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectAndAdvance('mostHelpfulFeature', opt, 5)}
                      className={`swiss-tap flex min-h-[56px] w-full items-center justify-between gap-4 rounded-xl border px-5 py-3 text-left text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] sm:text-base ${
                        selected
                          ? 'border-[#1B6B50] bg-[#EDF6F2] font-semibold text-[#134936] shadow-sm ring-1 ring-[#1B6B50]/30'
                          : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      <span className="leading-snug">{t.afterSurvey.helpfulFeatureOptions[opt]}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'animate-check-pop border-[#1B6B50] bg-[#1B6B50] text-white'
                            : 'border-[#D1CCC2] bg-[#F5F3EE]'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Final Optional Locality + Submit Step */}
          {step === FINAL_STEP_INDEX && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="swiss-eyebrow text-[#1B6B50]">
                  {answeredCount} / {TOTAL_REQUIRED} · {t.common.answeredCount}
                </p>
                <h2 className="font-display text-xl font-bold leading-snug text-[#1C1F24] sm:text-2xl">
                  {t.common.reviewSubmitTitle}
                </h2>
                <p className="text-sm leading-relaxed text-[#4E545E]">
                  {t.common.reviewSubmitHint}
                </p>
              </div>

              <div className="space-y-2.5 rounded-xl border border-[#E5E2DC] bg-[#F5F3EE] p-5">
                <label
                  htmlFor="after-ward"
                  className="block text-sm font-semibold text-[#1C1F24]"
                >
                  {t.afterSurvey.wardLabel}{' '}
                  <span className="font-mono text-xs font-normal text-[#6B727C]">
                    ({t.common.optional})
                  </span>
                </label>
                <input
                  id="after-ward"
                  type="text"
                  maxLength={FIELD_LIMITS.wardOrAreaMax}
                  value={draft.wardOrArea}
                  onChange={(e) => setDraft((prev) => ({ ...prev, wardOrArea: e.target.value }))}
                  placeholder={t.afterSurvey.wardPlaceholder}
                  className="swiss-input min-h-[48px] w-full px-4 py-2.5 text-sm text-[#1C1F24] placeholder:text-[#8A857C] sm:text-base"
                />
                <p className="text-xs text-[#6B727C]">{t.common.pressEnterHint}</p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="civic-btn-emerald inline-flex min-h-[52px] w-full items-center justify-center gap-2 px-8 py-3 text-base font-semibold disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] focus-visible:ring-offset-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                    <span>{t.common.submitting}</span>
                  </>
                ) : (
                  <>
                    <span>{t.afterSurvey.submitButton}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          )}

          {stepError && (
            <p role="alert" className="mt-4 flex items-center gap-2 text-xs font-medium text-[#8E2F28]">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{stepError}</span>
            </p>
          )}
        </div>

        {/* Footer Wizard Controls */}
        <div className="flex items-center justify-between border-t border-[#E5E2DC] bg-[#F5F3EE] px-5 py-4 sm:px-8">
          <button
            type="button"
            onClick={() => goToStep(step - 1)}
            disabled={step === 0}
            className="swiss-btn-secondary inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-xs font-semibold sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.common.back}</span>
          </button>

          {step < FINAL_STEP_INDEX && (
            <button
              type="button"
              onClick={handleNext}
              className="civic-btn-emerald inline-flex min-h-[42px] items-center gap-2 px-5 py-2 text-xs font-semibold sm:text-sm"
            >
              <span>{t.common.next}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
