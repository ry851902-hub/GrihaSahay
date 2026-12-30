/**
 * Centralized Survey Configuration & Shared Awareness Scoring Weights
 *
 * TEAM CUSTOMIZATION NOTE:
 * To replace default survey questions with your final approved PPT/synopsis wording,
 * update the display labels in:
 *   - src/translations/en.ts
 *   - src/translations/hi.ts
 *   - src/translations/kn.ts
 * Keep the enum keys below unchanged so Firestore validation rules and
 * Admin Analytics charts continue working without schema migrations.
 */
import type {
  AfterSurveyAnswers,
  BeforeSurveyAnswers,
  EaseOfUnderstanding,
  MostHelpfulFeature,
  PaidOnlineBefore,
  PrimaryChallenge,
  RatingScale,
  WillUseOfficialPortal,
  YesNo,
  YesSomewhatNo,
} from '../types/models';

export const OFFICIAL_BBMP_PORTAL_URL = 'https://bbmptax.karnataka.gov.in';
export const APP_VERSION = '1.0.0' as const;

export const FIELD_LIMITS = {
  wardOrAreaMax: 100,
  nameMax: 80,
  suggestionsMin: 5,
  suggestionsMax: 1000,
  reportDescriptionMin: 10,
  reportDescriptionMax: 1000,
  referenceUrlMax: 300,
  clientSubmittedAtMax: 40,
} as const;

export const YES_SOMEWHAT_NO_OPTIONS: readonly YesSomewhatNo[] = ['yes', 'somewhat', 'no'];
export const YES_NO_OPTIONS: readonly YesNo[] = ['yes', 'no'];
export const PAID_ONLINE_OPTIONS: readonly PaidOnlineBefore[] = ['yes', 'no', 'not_applicable'];
export const WILL_USE_PORTAL_OPTIONS: readonly WillUseOfficialPortal[] = ['yes', 'maybe', 'no'];
export const RATING_OPTIONS: readonly RatingScale[] = [1, 2, 3, 4, 5];

export const PRIMARY_CHALLENGE_OPTIONS: readonly PrimaryChallenge[] = [
  'lack_of_awareness',
  'language_barrier',
  'portal_complexity',
  'trust_concerns',
  'none',
];

export const MOST_HELPFUL_FEATURE_OPTIONS: readonly MostHelpfulFeature[] = [
  'tax_guide',
  'local_language',
  'bbmp_redirect',
  'qr_poster',
];

export const EASE_OF_UNDERSTANDING_OPTIONS: readonly EaseOfUnderstanding[] = [
  'very_easy',
  'easy',
  'neutral',
  'difficult',
];

export const REPORT_PAGE_OPTIONS = [
  'guide',
  'announcements',
  'faq',
  'chatbot',
  'survey',
  'poster',
  'other',
] as const;

export const REPORT_ISSUE_TYPE_OPTIONS = [
  'outdated_info',
  'incorrect_detail',
  'broken_link',
  'translation_error',
  'accessibility',
  'other',
] as const;

// Equal weighting (25 points each = 100 max) shared identically across
// Before-Awareness and After-Awareness surveys for valid gain comparison.
export function computeAwarenessScoreFromParts(
  understandsTax: YesSomewhatNo,
  knowsPortal: YesNo,
  knowsDocuments: YesSomewhatNo,
  confidence: RatingScale
): number {
  const taxPts = understandsTax === 'yes' ? 25 : understandsTax === 'somewhat' ? 12 : 0;
  const portalPts = knowsPortal === 'yes' ? 25 : 0;
  const docsPts = knowsDocuments === 'yes' ? 25 : knowsDocuments === 'somewhat' ? 12 : 0;
  const clampedConf = Math.max(1, Math.min(5, Math.round(confidence)));
  const confPts = Math.round(((clampedConf - 1) / 4) * 25);
  return Math.max(0, Math.min(100, taxPts + portalPts + docsPts + confPts));
}

export function computeBeforeAwarenessScore(answers: BeforeSurveyAnswers): number {
  return computeAwarenessScoreFromParts(
    answers.knowsHouseTax,
    answers.knowsOfficialPortal,
    answers.knowsRequiredDocuments,
    answers.confidenceLevel
  );
}

export function computeAfterAwarenessScore(answers: AfterSurveyAnswers): number {
  return computeAwarenessScoreFromParts(
    answers.understandsHouseTaxNow,
    answers.knowsOfficialPortalNow,
    answers.knowsRequiredDocumentsNow,
    answers.confidenceLevelAfter
  );
}
