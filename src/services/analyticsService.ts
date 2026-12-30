import type {
  AdminAnalyticsSummary,
  AfterSurveyRecord,
  BeforeSurveyRecord,
  FeedbackRecord,
  MostHelpfulFeature,
  PrimaryChallenge,
  SupportedLanguage,
} from '../types/models';

const CHALLENGE_LABELS: Record<PrimaryChallenge, string> = {
  lack_of_awareness: 'Lack of Awareness',
  language_barrier: 'Language Barrier',
  portal_complexity: 'Portal Complexity',
  trust_concerns: 'Trust / Scam Concerns',
  none: 'No Major Challenge',
};

const HELPFUL_FEATURE_LABELS: Record<MostHelpfulFeature, string> = {
  tax_guide: 'House-Tax Guide',
  local_language: 'Local Language Support',
  bbmp_redirect: 'Official BBMP Link',
  qr_poster: 'QR Code & Poster',
};

function safeAverage(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  const avg = sum / values.length;
  return Number.isFinite(avg) ? Math.round(avg * 10) / 10 : null;
}

function safePercent(count: number, total: number): number | null {
  if (total <= 0) return null;
  const pct = (count / total) * 100;
  return Number.isFinite(pct) ? Math.round(pct) : null;
}

export function computeAdminAnalytics(
  beforeRecords: BeforeSurveyRecord[],
  afterRecords: AfterSurveyRecord[],
  feedbackRecords: FeedbackRecord[]
): AdminAnalyticsSummary {
  const beforeCount = beforeRecords.length;
  const afterCount = afterRecords.length;
  const feedbackCount = feedbackRecords.length;

  const avgBeforeAwareness = safeAverage(beforeRecords.map((r) => Number(r.awarenessScore) || 0));
  const avgAfterAwareness = safeAverage(afterRecords.map((r) => Number(r.awarenessScore) || 0));

  const awarenessGainDelta =
    avgBeforeAwareness !== null && avgAfterAwareness !== null
      ? Math.round((avgAfterAwareness - avgBeforeAwareness) * 10) / 10
      : null;

  const avgBeforeConfidence = safeAverage(
    beforeRecords.map((r) => Number(r.answers?.confidenceLevel) || 0).filter((v) => v > 0)
  );
  const avgAfterConfidence = safeAverage(
    afterRecords.map((r) => Number(r.answers?.confidenceLevelAfter) || 0).filter((v) => v > 0)
  );

  const portalBeforeYes = beforeRecords.filter(
    (r) => r.answers?.knowsOfficialPortal === 'yes'
  ).length;
  const portalAfterYes = afterRecords.filter(
    (r) => r.answers?.knowsOfficialPortalNow === 'yes'
  ).length;

  const portalAwarenessBeforePct = safePercent(portalBeforeYes, beforeCount);
  const portalAwarenessAfterPct = safePercent(portalAfterYes, afterCount);

  const avgFeedbackRating = safeAverage(
    feedbackRecords.map((r) => Number(r.overallRating) || 0).filter((v) => v > 0)
  );
  const avgLanguageClarityRating = safeAverage(
    feedbackRecords.map((r) => Number(r.languageClarityRating) || 0).filter((v) => v > 0)
  );

  const langCounts: Record<SupportedLanguage, number> = { en: 0, hi: 0, kn: 0 };
  for (const r of [...beforeRecords, ...afterRecords, ...feedbackRecords]) {
    if (r.language === 'en' || r.language === 'hi' || r.language === 'kn') {
      langCounts[r.language] += 1;
    }
  }

  const languageBreakdown = [
    { code: 'en' as const, label: 'English', count: langCounts.en },
    { code: 'hi' as const, label: 'हिंदी', count: langCounts.hi },
    { code: 'kn' as const, label: 'ಕನ್ನಡ', count: langCounts.kn },
  ];

  const ratingCounts = [1, 2, 3, 4, 5].map((star) => ({
    key: String(star),
    label: `${star}★`,
    count: feedbackRecords.filter((r) => r.overallRating === star).length,
  }));

  const challengesMap: Record<PrimaryChallenge, number> = {
    lack_of_awareness: 0,
    language_barrier: 0,
    portal_complexity: 0,
    trust_concerns: 0,
    none: 0,
  };
  for (const r of beforeRecords) {
    const ch = r.answers?.primaryChallenge;
    if (ch && ch in challengesMap) {
      challengesMap[ch] += 1;
    }
  }

  const challengesBreakdown = (Object.keys(challengesMap) as PrimaryChallenge[]).map((key) => ({
    key,
    label: CHALLENGE_LABELS[key],
    count: challengesMap[key],
  }));

  const helpfulMap: Record<MostHelpfulFeature, number> = {
    tax_guide: 0,
    local_language: 0,
    bbmp_redirect: 0,
    qr_poster: 0,
  };
  for (const r of afterRecords) {
    const feat = r.answers?.mostHelpfulFeature;
    if (feat && feat in helpfulMap) {
      helpfulMap[feat] += 1;
    }
  }

  const helpfulFeaturesBreakdown = (Object.keys(helpfulMap) as MostHelpfulFeature[]).map((key) => ({
    key,
    label: HELPFUL_FEATURE_LABELS[key],
    count: helpfulMap[key],
  }));

  return {
    beforeCount,
    afterCount,
    feedbackCount,
    avgBeforeAwareness,
    avgAfterAwareness,
    awarenessGainDelta,
    avgBeforeConfidence,
    avgAfterConfidence,
    portalAwarenessBeforePct,
    portalAwarenessAfterPct,
    avgFeedbackRating,
    avgLanguageClarityRating,
    languageBreakdown,
    ratingDistribution: ratingCounts,
    challengesBreakdown,
    helpfulFeaturesBreakdown,
  };
}
