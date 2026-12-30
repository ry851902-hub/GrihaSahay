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
  PAID_ONLINE_OPTIONS,
  PRIMARY_CHALLENGE_OPTIONS,
  RATING_OPTIONS,
  YES_NO_OPTIONS,
  YES_SOMEWHAT_NO_OPTIONS,
  computeBeforeAwarenessScore,
} from '../config/surveyConfig';
import { useLanguage } from '../contexts/LanguageContext';
import { isFirebaseConfigured } from '../firebase/firebase';
import {
  getFriendlyFirestoreErrorMessage,
  submitBeforeSurvey,
} from '../services/surveyService';
import type {
  PaidOnlineBefore,
  PrimaryChallenge,
  RatingScale,
  YesNo,
  YesSomewhatNo,
} from '../types/models';

const SESSION_KEY = 'tax_sahay_before_submitted';
const TOTAL_REQUIRED = 6;
const FINAL_STEP_INDEX = 6; // 0..5 = Q1..Q6, 6 = Optional Ward + Submit

interface FormDraft {
  wardOrArea: string;
  knowsHouseTax: YesSomewhatNo | null;
  knowsOfficialPortal: YesNo | null;
  paidOnlineBefore: PaidOnlineBefore | null;
  confidenceLevel: RatingScale | null;
  knowsRequiredDocuments: YesSomewhatNo | null;
  primaryChallenge: PrimaryChallenge | null;
}

const INITIAL_DRAFT: FormDraft = {
  wardOrArea: '',
  knowsHouseTax: null,
  knowsOfficialPortal: null,
  paidOnlineBefore: null,
  confidenceLevel: null,
  knowsRequiredDocuments: null,
  primaryChallenge: null,
};

function hasSessionSubmission(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function BeforeSurvey() {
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
      Boolean(draft.knowsHouseTax),
      Boolean(draft.knowsOfficialPortal),
      Boolean(draft.paidOnlineBefore),
      Boolean(draft.confidenceLevel),
      Boolean(draft.knowsRequiredDocuments),
      Boolean(draft.primaryChallenge),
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
      setStepError(t.beforeSurvey.validationMissing);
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
      setStepError(t.beforeSurvey.validationMissing);
      return;
    }

    const answers = {
      knowsHouseTax: draft.knowsHouseTax!,
      knowsOfficialPortal: draft.knowsOfficialPortal!,
      paidOnlineBefore: draft.paidOnlineBefore!,
      confidenceLevel: draft.confidenceLevel!,
      knowsRequiredDocuments: draft.knowsRequiredDocuments!,
      primaryChallenge: draft.primaryChallenge!,
    };

    setSubmitting(true);
    try {
      await submitBeforeSurvey({
        language,
        wardOrArea: draft.wardOrArea,
        answers,
      });

      const score = computeBeforeAwarenessScore(answers);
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
          <p className="swiss-eyebrow mt-5 text-[#1B6B50]">{t.beforeSurvey.badge}</p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1C1F24] sm:text-3xl">
            {t.beforeSurvey.successTitle}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4E545E]">
            {t.beforeSurvey.successText}
          </p>

          <div className="mx-auto mt-7 max-w-xs rounded-xl border border-[#DCE5EE] bg-[#EEF2F6]/70 p-6">
            <p className="swiss-eyebrow text-[#0B1E36]">{t.beforeSurvey.successScoreLabel}</p>
            <p className="mt-2 font-sans text-4xl font-semibold text-[#0F2744] tabular-nums">
              {submittedScore}
              <span className="ml-1 text-base font-normal text-[#6B727C]">/ 100</span>
            </p>
          </div>

          <p className="mt-4 font-mono text-xs text-[#6B727C]">{t.beforeSurvey.successRecordNote}</p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/guide"
              className="swiss-btn-primary inline-flex min-h-[48px] items-center justify-center gap-2 px-6 py-3 text-sm font-semibold"
            >
              <span>{t.beforeSurvey.successNextCta}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleStartAnother}
              className="swiss-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-2 px-5 py-3 text-sm font-semibold"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.beforeSurvey.submitAnotherResident}</span>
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
        <p className="swiss-eyebrow text-[#0F2744]">{t.beforeSurvey.badge}</p>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24] sm:text-[2rem]">
          {t.beforeSurvey.pageTitle}
        </h1>
        <p className="max-w-[60ch] text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]">
          {t.beforeSurvey.pageSubtitle}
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
        <div className="flex flex-col gap-3 rounded-xl border border-[#C5D0DC] bg-[#EEF2F6]/80 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="font-semibold text-[#1C1F24]">{t.beforeSurvey.alreadySubmittedTitle}</p>
            <p className="leading-relaxed text-[#4E545E]">{t.beforeSurvey.alreadySubmittedText}</p>
          </div>
          <button
            type="button"
            onClick={handleStartAnother}
            className="swiss-btn-secondary inline-flex min-h-[40px] shrink-0 items-center justify-center px-4 py-2 text-xs font-semibold sm:text-sm"
          >
            {t.beforeSurvey.submitAnotherResident}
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
          <span className="font-semibold text-[#0F2744] tabular-nums">{progressPct}%</span>
        </div>

        <div
          className="h-2 w-full overflow-hidden rounded-full bg-[#E5E2DC]"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-[#0F2744] transition-all duration-300 ease-out"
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
                    ? 'border-[#0F2744] bg-[#0F2744] text-white shadow-sm shadow-[#0F2744]/25'
                    : done
                      ? 'border-[#C5D0DC] bg-[#EEF2F6] text-[#0F2744] hover:border-[#A6B6C7]'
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
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#0F2744] tabular-nums sm:text-3xl">
                  01
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.beforeSurvey.q1.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="space-y-3">
                {YES_SOMEWHAT_NO_OPTIONS.map((opt) => {
                  const selected = draft.knowsHouseTax === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectAndAdvance('knowsHouseTax', opt, 0)}
                      className={`swiss-tap flex min-h-[58px] w-full items-center justify-between gap-4 rounded-xl border px-5 py-3.5 text-left text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
                        selected
                          ? 'border-[#0F2744] bg-[#EEF2F6] font-semibold text-[#0B1E36] shadow-sm ring-1 ring-[#0F2744]/30'
                          : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      <span className="leading-snug">{t.beforeSurvey.yesSomewhatNo[opt]}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'animate-check-pop border-[#0F2744] bg-[#0F2744] text-white'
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
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#0F2744] tabular-nums sm:text-3xl">
                  02
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.beforeSurvey.q2.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {YES_NO_OPTIONS.map((opt) => {
                  const selected = draft.knowsOfficialPortal === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectAndAdvance('knowsOfficialPortal', opt, 1)}
                      className={`swiss-tap flex min-h-[72px] w-full items-center justify-between gap-4 rounded-xl border px-5 py-4 text-left text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
                        selected
                          ? 'border-[#0F2744] bg-[#EEF2F6] font-semibold text-[#0B1E36] shadow-sm ring-1 ring-[#0F2744]/30'
                          : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      <span className="leading-snug">{t.beforeSurvey.yesNo[opt]}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'animate-check-pop border-[#0F2744] bg-[#0F2744] text-white'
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
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#0F2744] tabular-nums sm:text-3xl">
                  03
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.beforeSurvey.q3.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="space-y-3">
                {PAID_ONLINE_OPTIONS.map((opt) => {
                  const selected = draft.paidOnlineBefore === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectAndAdvance('paidOnlineBefore', opt, 2)}
                      className={`swiss-tap flex min-h-[58px] w-full items-center justify-between gap-4 rounded-xl border px-5 py-3.5 text-left text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
                        selected
                          ? 'border-[#0F2744] bg-[#EEF2F6] font-semibold text-[#0B1E36] shadow-sm ring-1 ring-[#0F2744]/30'
                          : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      <span className="leading-snug">{t.beforeSurvey.paidOnlineOptions[opt]}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'animate-check-pop border-[#0F2744] bg-[#0F2744] text-white'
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
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#0F2744] tabular-nums sm:text-3xl">
                  04
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.beforeSurvey.q4.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-5 gap-2.5">
                  {RATING_OPTIONS.map((num) => {
                    const selected = draft.confidenceLevel === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => selectAndAdvance('confidenceLevel', num, 3)}
                        className={`swiss-tap relative flex min-h-[72px] flex-col items-center justify-center rounded-xl border font-sans text-xl font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
                          selected
                            ? 'border-[#0F2744] bg-[#0F2744] text-white'
                            : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                        }`}
                      >
                        <span>{num}</span>
                        {selected && (
                          <span className="animate-check-pop absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[#0F2744]">
                            <Check className="h-2.5 w-2.5" aria-hidden="true" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-between text-xs font-medium text-[#6B727C]">
                  <span>{t.beforeSurvey.q4Low}</span>
                  <span>{t.beforeSurvey.q4High}</span>
                </div>
              </div>
            </div>
          )}

          {/* Q5 */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#0F2744] tabular-nums sm:text-3xl">
                  05
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.beforeSurvey.q5.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="space-y-3">
                {YES_SOMEWHAT_NO_OPTIONS.map((opt) => {
                  const selected = draft.knowsRequiredDocuments === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectAndAdvance('knowsRequiredDocuments', opt, 4)}
                      className={`swiss-tap flex min-h-[58px] w-full items-center justify-between gap-4 rounded-xl border px-5 py-3.5 text-left text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
                        selected
                          ? 'border-[#0F2744] bg-[#EEF2F6] font-semibold text-[#0B1E36] shadow-sm ring-1 ring-[#0F2744]/30'
                          : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      <span className="leading-snug">{t.beforeSurvey.yesSomewhatNo[opt]}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'animate-check-pop border-[#0F2744] bg-[#0F2744] text-white'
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
                <span className="inline-block font-sans text-2xl font-semibold leading-none text-[#0F2744] tabular-nums sm:text-3xl">
                  06
                </span>
                <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1F24] sm:text-[22px]">
                  {t.beforeSurvey.q6.replace(/^\d+\.\s*/, '')}
                </h2>
                <p className="text-xs font-medium text-[#6B727C]">{t.common.tapToAdvance}</p>
              </div>

              <div className="space-y-2.5">
                {PRIMARY_CHALLENGE_OPTIONS.map((opt) => {
                  const selected = draft.primaryChallenge === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectAndAdvance('primaryChallenge', opt, 5)}
                      className={`swiss-tap flex min-h-[56px] w-full items-center justify-between gap-4 rounded-xl border px-5 py-3 text-left text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] sm:text-base ${
                        selected
                          ? 'border-[#0F2744] bg-[#EEF2F6] font-semibold text-[#0B1E36] shadow-sm ring-1 ring-[#0F2744]/30'
                          : 'border-[#E5E2DC] bg-white text-[#1C1F24] hover:border-[#8A857C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      <span className="leading-snug">{t.beforeSurvey.challengeOptions[opt]}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'animate-check-pop border-[#0F2744] bg-[#0F2744] text-white'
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
                  htmlFor="before-ward"
                  className="block text-sm font-semibold text-[#1C1F24]"
                >
                  {t.beforeSurvey.wardLabel}{' '}
                  <span className="font-mono text-xs font-normal text-[#6B727C]">
                    ({t.common.optional})
                  </span>
                </label>
                <input
                  id="before-ward"
                  type="text"
                  maxLength={FIELD_LIMITS.wardOrAreaMax}
                  value={draft.wardOrArea}
                  onChange={(e) => setDraft((prev) => ({ ...prev, wardOrArea: e.target.value }))}
                  placeholder={t.beforeSurvey.wardPlaceholder}
                  className="swiss-input min-h-[48px] w-full px-4 py-2.5 text-sm text-[#1C1F24] placeholder:text-[#8A857C] sm:text-base"
                />
                <p className="text-xs text-[#6B727C]">{t.common.pressEnterHint}</p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="swiss-btn-primary inline-flex min-h-[52px] w-full items-center justify-center gap-2 px-8 py-3 text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                    <span>{t.common.submitting}</span>
                  </>
                ) : (
                  <>
                    <span>{t.beforeSurvey.submitButton}</span>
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
              className="swiss-btn-primary inline-flex min-h-[42px] items-center gap-2 px-5 py-2 text-xs font-semibold sm:text-sm"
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
