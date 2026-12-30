import { useState, type FormEvent } from 'react';
import { AlertCircle, Check, Loader2, RotateCcw, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AnimatedSuccessCheck } from '../components/AnimatedSuccessCheck';
import {
  EASE_OF_UNDERSTANDING_OPTIONS,
  FIELD_LIMITS,
  RATING_OPTIONS,
} from '../config/surveyConfig';
import { useLanguage } from '../contexts/LanguageContext';
import { isFirebaseConfigured } from '../firebase/firebase';
import { getFriendlyFirestoreErrorMessage, submitFeedback } from '../services/surveyService';
import type { EaseOfUnderstanding, RatingScale } from '../types/models';

interface StarSelectorProps {
  id: string;
  label: string;
  value: RatingScale | null;
  onChange: (rating: RatingScale) => void;
  ariaPrefix: string;
  error?: string;
}

function StarSelector({ id, label, value, onChange, ariaPrefix, error }: StarSelectorProps) {
  return (
    <fieldset
      id={id}
      className={`space-y-3 p-5 sm:p-6 ${error ? 'bg-[#FBF2F1]/70' : 'bg-white'}`}
    >
      <legend className="text-base font-semibold leading-relaxed text-[#1C1F24]">
        {label}{' '}
        <span className="text-[#A63A32]" aria-hidden="true">
          *
        </span>
      </legend>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {RATING_OPTIONS.map((num) => {
          const active = value !== null && num <= value;
          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              aria-pressed={value === num}
              aria-label={`${ariaPrefix} ${num} / 5`}
              className={`swiss-tap inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
                active
                  ? 'border-[#A67222] bg-[#FAF4E8] text-[#A67222]'
                  : 'border-[#E5E2DC] bg-[#FAF9F6] text-[#8A857C] hover:border-[#DCC292] hover:bg-[#FAF4E8]/60 hover:text-[#A67222]'
              }`}
            >
              <Star
                className="h-5 w-5"
                fill={active ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
          );
        })}
        {value !== null && (
          <span className="ml-2 font-mono text-sm font-semibold text-[#8C5A16] tabular-nums">
            {value} / 5
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-[#8E2F28]">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function Feedback() {
  const { language, t } = useLanguage();
  const [name, setName] = useState('');
  const [wardOrArea, setWardOrArea] = useState('');
  const [overallRating, setOverallRating] = useState<RatingScale | null>(null);
  const [easeOfUnderstanding, setEaseOfUnderstanding] = useState<EaseOfUnderstanding | null>(null);
  const [languageClarityRating, setLanguageClarityRating] = useState<RatingScale | null>(null);
  const [suggestions, setSuggestions] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const trimmedSuggestions = suggestions.trim();
    const nextErrors: Record<string, string> = {};

    if (!overallRating) nextErrors.overallRating = t.feedback.validationRating;
    if (!easeOfUnderstanding) nextErrors.easeOfUnderstanding = t.feedback.validationEase;
    if (!languageClarityRating)
      nextErrors.languageClarityRating = t.feedback.validationRating;
    if (trimmedSuggestions.length < FIELD_LIMITS.suggestionsMin) {
      nextErrors.suggestions = t.feedback.validationSuggestionsMin;
    } else if (trimmedSuggestions.length > FIELD_LIMITS.suggestionsMax) {
      nextErrors.suggestions = t.feedback.validationSuggestionsMax;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      document.getElementById(`feedback-q-${firstKey}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedback({
        language,
        name,
        wardOrArea,
        overallRating: overallRating!,
        easeOfUnderstanding: easeOfUnderstanding!,
        languageClarityRating: languageClarityRating!,
        suggestions: trimmedSuggestions,
      });
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        getFriendlyFirestoreErrorMessage(
          err,
          'Could not save your feedback. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setName('');
    setWardOrArea('');
    setOverallRating(null);
    setEaseOfUnderstanding(null);
    setLanguageClarityRating(null);
    setSuggestions('');
    setErrors({});
    setSubmitError(null);
    setSubmitted(false);
  };

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="civic-card animate-slide-next rounded-xl p-8 text-center sm:p-12">
          <AnimatedSuccessCheck />
          <p className="swiss-eyebrow mt-5 text-[#1B6B50]">{t.nav.feedback}</p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1C1F24] sm:text-3xl">
            {t.feedback.successTitle}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4E545E]">{t.feedback.successText}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/"
              className="swiss-btn-primary inline-flex min-h-[48px] items-center justify-center px-6 py-3 text-sm font-semibold"
            >
              {t.feedback.successNextCta}
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="swiss-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-2 px-5 py-3 text-sm font-semibold"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.feedback.submitAnother}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <header className="space-y-2 pb-1">
        <p className="swiss-eyebrow text-[#0F2744]">1–5★ · {t.nav.feedback}</p>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24] sm:text-[2rem]">
          {t.feedback.pageTitle}
        </h1>
        <p className="max-w-[60ch] text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]">{t.feedback.pageSubtitle}</p>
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

      <form
        onSubmit={handleSubmit}
        noValidate
        className="civic-card divide-y divide-[#F1EFEA] overflow-hidden rounded-xl"
      >
        {Object.keys(errors).length > 0 && (
          <div
            role="alert"
            className="flex items-start gap-2.5 bg-[#FBF2F1] p-4 text-sm font-medium text-[#7A2721]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8E2F28]" aria-hidden="true" />
            <span>{t.feedback.validationSummary}</span>
          </div>
        )}

        {submitError && (
          <div role="alert" className="bg-[#FBF2F1] p-4 text-sm text-[#7A2721]">
            <p className="font-semibold">{t.common.submitErrorTitle}</p>
            <p className="mt-1 leading-relaxed">{submitError}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 bg-white p-5 sm:grid-cols-2 sm:p-6">
          <div className="space-y-2">
            <label htmlFor="feedback-name" className="block text-sm font-semibold text-[#1C1F24]">
              {t.feedback.nameLabel}{' '}
              <span className="font-mono text-xs font-normal text-[#6B727C]">
                ({t.common.optional})
              </span>
            </label>
            <input
              id="feedback-name"
              type="text"
              maxLength={FIELD_LIMITS.nameMax}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.feedback.namePlaceholder}
              className="swiss-input min-h-[48px] w-full px-4 py-2.5 text-sm text-[#1C1F24] placeholder:text-[#8A857C] sm:text-base"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="feedback-ward" className="block text-sm font-semibold text-[#1C1F24]">
              {t.feedback.wardLabel}{' '}
              <span className="font-mono text-xs font-normal text-[#6B727C]">
                ({t.common.optional})
              </span>
            </label>
            <input
              id="feedback-ward"
              type="text"
              maxLength={FIELD_LIMITS.wardOrAreaMax}
              value={wardOrArea}
              onChange={(e) => setWardOrArea(e.target.value)}
              placeholder={t.feedback.wardPlaceholder}
              className="swiss-input min-h-[48px] w-full px-4 py-2.5 text-sm text-[#1C1F24] placeholder:text-[#8A857C] sm:text-base"
            />
          </div>
        </div>

        <StarSelector
          id="feedback-q-overallRating"
          label={t.feedback.overallRatingLabel}
          value={overallRating}
          onChange={(val) => {
            setOverallRating(val);
            clearError('overallRating');
          }}
          ariaPrefix={t.feedback.ratingAriaPrefix}
          error={errors.overallRating}
        />

        <fieldset
          id="feedback-q-easeOfUnderstanding"
          className={`space-y-3 p-5 sm:p-6 ${
            errors.easeOfUnderstanding ? 'bg-[#FBF2F1]/70' : 'bg-white'
          }`}
        >
          <legend className="text-base font-semibold leading-relaxed text-[#1C1F24]">
            {t.feedback.easeLabel}{' '}
            <span className="text-[#A63A32]" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {EASE_OF_UNDERSTANDING_OPTIONS.map((opt) => {
              const selected = easeOfUnderstanding === opt;
              return (
                <label
                  key={opt}
                  className={`swiss-tap flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium sm:text-[15px] ${
                    selected
                      ? 'border-[#0F2744] bg-[#EEF2F6] font-semibold text-[#0F2744]'
                      : 'border-[#E5E2DC] bg-[#FAF9F6] text-[#1C1F24] hover:border-[#C5D0DC] hover:bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="easeOfUnderstanding"
                    value={opt}
                    checked={selected}
                    onChange={() => {
                      setEaseOfUnderstanding(opt);
                      clearError('easeOfUnderstanding');
                    }}
                    className="sr-only"
                  />
                  <span>{t.feedback.easeOptions[opt]}</span>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      selected
                        ? 'animate-check-pop border-[#0F2744] bg-[#0F2744] text-white'
                        : 'border-[#D1CCC2] bg-white'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                  </span>
                </label>
              );
            })}
          </div>
          {errors.easeOfUnderstanding && (
            <p role="alert" className="text-xs font-medium text-[#8E2F28]">
              {errors.easeOfUnderstanding}
            </p>
          )}
        </fieldset>

        <StarSelector
          id="feedback-q-languageClarityRating"
          label={t.feedback.languageClarityLabel}
          value={languageClarityRating}
          onChange={(val) => {
            setLanguageClarityRating(val);
            clearError('languageClarityRating');
          }}
          ariaPrefix={t.feedback.ratingAriaPrefix}
          error={errors.languageClarityRating}
        />

        <div
          id="feedback-q-suggestions"
          className={`space-y-2.5 p-5 sm:p-6 ${
            errors.suggestions ? 'bg-[#FBF2F1]/70' : 'bg-white'
          }`}
        >
          <label
            htmlFor="feedback-suggestions"
            className="block text-base font-semibold text-[#1C1F24]"
          >
            {t.feedback.suggestionsLabel}{' '}
            <span className="text-[#A63A32]" aria-hidden="true">
              *
            </span>
          </label>
          <textarea
            id="feedback-suggestions"
            rows={4}
            maxLength={FIELD_LIMITS.suggestionsMax}
            value={suggestions}
            onChange={(e) => {
              setSuggestions(e.target.value);
              clearError('suggestions');
            }}
            placeholder={t.feedback.suggestionsPlaceholder}
            className="swiss-input w-full px-4 py-3 text-sm leading-relaxed text-[#1C1F24] placeholder:text-[#8A857C] sm:text-base"
          />
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#8E2F28]">{errors.suggestions ?? ''}</span>
            <span className="shrink-0 font-mono text-[#6B727C] tabular-nums">
              {suggestions.length} / {FIELD_LIMITS.suggestionsMax}
            </span>
          </div>
        </div>

        <div className="bg-[#F5F3EE] p-5 sm:p-6">
          <button
            type="submit"
            disabled={submitting}
            className="swiss-btn-primary inline-flex min-h-[50px] w-full items-center justify-center gap-2 px-8 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2 sm:w-auto sm:text-base"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                <span>{t.common.submitting}</span>
              </>
            ) : (
              <span>{t.feedback.submitButton}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
