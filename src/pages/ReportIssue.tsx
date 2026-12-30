import { useState, type FormEvent } from 'react';
import { AlertCircle, Flag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AnimatedSuccessCheck } from '../components/AnimatedSuccessCheck';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import {
  FIELD_LIMITS,
  REPORT_ISSUE_TYPE_OPTIONS,
  REPORT_PAGE_OPTIONS,
} from '../config/surveyConfig';
import { useLanguage } from '../contexts/LanguageContext';
import {
  getFriendlyFirestoreErrorMessage,
  submitIssueReport,
} from '../services/surveyService';
import type { ReportIssueType, ReportPageSection } from '../types/models';

export function ReportIssue() {
  const { language, t } = useLanguage();
  const [pageOrSection, setPageOrSection] = useState<ReportPageSection>('guide');
  const [issueType, setIssueType] = useState<ReportIssueType>('outdated_info');
  const [description, setDescription] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!(REPORT_PAGE_OPTIONS as readonly string[]).includes(pageOrSection)) {
      next.pageOrSection = t.report.validationPage;
    }
    if (!(REPORT_ISSUE_TYPE_OPTIONS as readonly string[]).includes(issueType)) {
      next.issueType = t.report.validationIssueType;
    }
    const cleanDesc = description.trim();
    if (cleanDesc.length < FIELD_LIMITS.reportDescriptionMin) {
      next.description = t.report.validationDescriptionMin;
    } else if (cleanDesc.length > FIELD_LIMITS.reportDescriptionMax) {
      next.description = t.report.validationDescriptionMax;
    }
    const cleanUrl = referenceUrl.trim();
    if (cleanUrl) {
      try {
        const parsed = new URL(cleanUrl);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          next.referenceUrl = t.report.validationUrl;
        }
      } catch {
        next.referenceUrl = t.report.validationUrl;
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await submitIssueReport({
        language,
        pageOrSection,
        issueType,
        description,
        referenceUrl,
      });
      setSubmitted(true);
      setDescription('');
      setReferenceUrl('');
    } catch (err) {
      setSubmitError(
        getFriendlyFirestoreErrorMessage(
          err,
          'Unable to save your report right now. Please try again in a moment.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <DisclaimerBanner />

      <header className="space-y-2 border-b border-[#E5E2DC] pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2744]">
          <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.nav.report}</span>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24] sm:text-[2rem]">
          {t.report.pageTitle}
        </h1>
        <p className="max-w-[62ch] text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]">
          {t.report.pageSubtitle}
        </p>
      </header>

      {submitted ? (
        <section className="civic-card space-y-5 p-8 text-center sm:p-10">
          <div className="mx-auto flex justify-center">
            <AnimatedSuccessCheck />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#1C1F24]">
            {t.report.successTitle}
          </h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[#4E545E]">
            {t.report.successText}
          </p>
          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="swiss-btn-secondary min-h-[46px] px-5 py-2.5 text-sm font-semibold"
            >
              {t.report.submitAnother}
            </button>
            <Link
              to="/"
              className="swiss-btn-primary inline-flex min-h-[46px] items-center justify-center px-5 py-2.5 text-sm font-semibold"
            >
              {t.common.backToHome}
            </Link>
          </div>
        </section>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="civic-card space-y-6 p-6 sm:p-8">
          {Object.keys(errors).length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#E6C3C0] bg-[#FBF2F1] px-4 py-3 text-sm text-[#7A2721]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.report.validationSummary}</span>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#E6C3C0] bg-[#FBF2F1] px-4 py-3 text-sm text-[#7A2721]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="report-page-select"
                className="block text-sm font-semibold text-[#1C1F24]"
              >
                {t.report.pageLabel} <span className="text-[#A63A32]">*</span>
              </label>
              <select
                id="report-page-select"
                value={pageOrSection}
                onChange={(e) => setPageOrSection(e.target.value as ReportPageSection)}
                className="swiss-input min-h-[46px] w-full px-3.5 py-2.5 text-sm"
                aria-invalid={Boolean(errors.pageOrSection)}
              >
                {REPORT_PAGE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {t.report.pageOptions[opt]}
                  </option>
                ))}
              </select>
              {errors.pageOrSection && (
                <p className="text-xs font-medium text-[#A63A32]">{errors.pageOrSection}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="report-issue-type"
                className="block text-sm font-semibold text-[#1C1F24]"
              >
                {t.report.issueTypeLabel} <span className="text-[#A63A32]">*</span>
              </label>
              <select
                id="report-issue-type"
                value={issueType}
                onChange={(e) => setIssueType(e.target.value as ReportIssueType)}
                className="swiss-input min-h-[46px] w-full px-3.5 py-2.5 text-sm"
                aria-invalid={Boolean(errors.issueType)}
              >
                {REPORT_ISSUE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {t.report.issueTypeOptions[opt]}
                  </option>
                ))}
              </select>
              {errors.issueType && (
                <p className="text-xs font-medium text-[#A63A32]">{errors.issueType}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="report-description"
                className="block text-sm font-semibold text-[#1C1F24]"
              >
                {t.report.descriptionLabel} <span className="text-[#A63A32]">*</span>
              </label>
              <span className="font-mono text-xs text-[#6B727C]">
                {description.trim().length} / {FIELD_LIMITS.reportDescriptionMax}
              </span>
            </div>
            <textarea
              id="report-description"
              rows={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) {
                  setErrors((prev) => {
                    const copy = { ...prev };
                    delete copy.description;
                    return copy;
                  });
                }
              }}
              maxLength={FIELD_LIMITS.reportDescriptionMax}
              placeholder={t.report.descriptionPlaceholder}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'report-description-error' : undefined}
              className="swiss-input w-full px-3.5 py-3 text-sm leading-relaxed"
            />
            {errors.description && (
              <p
                id="report-description-error"
                className="text-xs font-medium text-[#A63A32]"
              >
                {errors.description}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="report-ref-url"
              className="block text-sm font-semibold text-[#1C1F24]"
            >
              {t.report.referenceUrlLabel}{' '}
              <span className="text-xs font-normal text-[#6B727C]">
                ({t.common.optional})
              </span>
            </label>
            <input
              id="report-ref-url"
              type="url"
              value={referenceUrl}
              onChange={(e) => {
                setReferenceUrl(e.target.value);
                if (errors.referenceUrl) {
                  setErrors((prev) => {
                    const copy = { ...prev };
                    delete copy.referenceUrl;
                    return copy;
                  });
                }
              }}
              maxLength={FIELD_LIMITS.referenceUrlMax}
              placeholder={t.report.referenceUrlPlaceholder}
              aria-invalid={Boolean(errors.referenceUrl)}
              aria-describedby="report-ref-url-hint"
              className="swiss-input min-h-[46px] w-full px-3.5 py-2.5 text-sm"
            />
            <p id="report-ref-url-hint" className="text-xs text-[#6B727C]">
              {errors.referenceUrl ? (
                <span className="font-medium text-[#A63A32]">{errors.referenceUrl}</span>
              ) : (
                t.report.referenceUrlHint
              )}
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E5E2DC] pt-5">
            <Link
              to="/"
              className="swiss-btn-secondary inline-flex min-h-[48px] items-center px-5 py-2.5 text-sm font-semibold"
            >
              {t.common.backToHome}
            </Link>
            <button
              type="submit"
              disabled={submitting}
              data-testid="report-submit-btn"
              className="swiss-btn-primary inline-flex min-h-[48px] items-center justify-center px-6 py-2.5 text-sm font-semibold"
            >
              {submitting ? t.common.submitting : t.report.submitButton}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
