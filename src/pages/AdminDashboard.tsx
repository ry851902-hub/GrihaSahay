import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  Inbox,
  LogOut,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { computeAdminAnalytics } from '../services/analyticsService';
import {
  exportAfterSurveysCsv,
  exportBeforeSurveysCsv,
  exportFeedbackCsv,
  exportIssueReportsCsv,
} from '../services/csvExportService';
import {
  fetchAfterSurveys,
  fetchBeforeSurveys,
  fetchFeedbackEntries,
  fetchIssueReports,
  formatRecordDate,
  getFriendlyFirestoreErrorMessage,
} from '../services/surveyService';
import type {
  AfterSurveyRecord,
  BeforeSurveyRecord,
  FeedbackRecord,
  IssueReportRecord,
  SupportedLanguage,
} from '../types/models';

type AdminTab = 'before' | 'after' | 'feedback' | 'reports';
type LangFilter = 'all' | SupportedLanguage;

const LANGUAGE_COLORS: Record<SupportedLanguage, string> = {
  en: '#0F2744',
  hi: '#1B6B50',
  kn: '#1C1F24',
};

const LANG_LABEL: Record<SupportedLanguage, string> = {
  en: 'EN',
  hi: 'हिंदी',
  kn: 'ಕನ್ನಡ',
};

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-[#D1CCC2] bg-[#FAF9F6] px-4 text-center">
      <Inbox className="h-6 w-6 text-[#8A857C]" aria-hidden="true" />
      <p className="mt-2 text-xs font-medium text-[#6B727C]">{message}</p>
    </div>
  );
}

export function AdminDashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [beforeRecords, setBeforeRecords] = useState<BeforeSurveyRecord[]>([]);
  const [afterRecords, setAfterRecords] = useState<AfterSurveyRecord[]>([]);
  const [feedbackRecords, setFeedbackRecords] = useState<FeedbackRecord[]>([]);
  const [reportRecords, setReportRecords] = useState<IssueReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('before');
  const [langFilter, setLangFilter] = useState<LangFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [before, after, feedback, reports] = await Promise.all([
        fetchBeforeSurveys(),
        fetchAfterSurveys(),
        fetchFeedbackEntries(),
        fetchIssueReports(),
      ]);
      setBeforeRecords(before);
      setAfterRecords(after);
      setFeedbackRecords(feedback);
      setReportRecords(reports);
      setLastRefreshed(new Date());
    } catch (err) {
      setError(
        getFriendlyFirestoreErrorMessage(
          err,
          'Unable to load live records from Cloud Firestore. Please verify administrator permissions and rules.'
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  const analytics = useMemo(
    () => computeAdminAnalytics(beforeRecords, afterRecords, feedbackRecords),
    [beforeRecords, afterRecords, feedbackRecords]
  );

  const comparisonChartData = useMemo(
    () => [
      {
        metric: 'Avg Awareness (%)',
        Before: analytics.avgBeforeAwareness ?? 0,
        After: analytics.avgAfterAwareness ?? 0,
      },
      {
        metric: 'Portal Knowledge (%)',
        Before: analytics.portalAwarenessBeforePct ?? 0,
        After: analytics.portalAwarenessAfterPct ?? 0,
      },
      {
        metric: 'Confidence (×20%)',
        Before:
          analytics.avgBeforeConfidence !== null
            ? Math.round((analytics.avgBeforeConfidence / 5) * 100)
            : 0,
        After:
          analytics.avgAfterConfidence !== null
            ? Math.round((analytics.avgAfterConfidence / 5) * 100)
            : 0,
      },
    ],
    [analytics]
  );

  const activeLanguageData = useMemo(
    () => analytics.languageBreakdown.filter((item) => item.count > 0),
    [analytics.languageBreakdown]
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredBefore = useMemo(() => {
    return beforeRecords.filter((r) => {
      if (langFilter !== 'all' && r.language !== langFilter) return false;
      if (!normalizedSearch) return true;
      const haystack = [
        r.id,
        r.wardOrArea,
        r.answers?.primaryChallenge,
        r.answers?.knowsHouseTax,
        r.answers?.knowsOfficialPortal,
        r.language,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [beforeRecords, langFilter, normalizedSearch]);

  const filteredAfter = useMemo(() => {
    return afterRecords.filter((r) => {
      if (langFilter !== 'all' && r.language !== langFilter) return false;
      if (!normalizedSearch) return true;
      const haystack = [
        r.id,
        r.wardOrArea,
        r.answers?.mostHelpfulFeature,
        r.answers?.understandsHouseTaxNow,
        r.answers?.knowsOfficialPortalNow,
        r.language,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [afterRecords, langFilter, normalizedSearch]);

  const filteredFeedback = useMemo(() => {
    return feedbackRecords.filter((r) => {
      if (langFilter !== 'all' && r.language !== langFilter) return false;
      if (!normalizedSearch) return true;
      const haystack = [r.id, r.name, r.wardOrArea, r.suggestions, r.easeOfUnderstanding, r.language]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [feedbackRecords, langFilter, normalizedSearch]);

  const filteredReports = useMemo(() => {
    return reportRecords.filter((r) => {
      if (langFilter !== 'all' && r.language !== langFilter) return false;
      if (!normalizedSearch) return true;
      const haystack = [
        r.id,
        r.pageOrSection,
        r.issueType,
        r.description,
        r.referenceUrl,
        r.language,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [reportRecords, langFilter, normalizedSearch]);

  const totalSubmissions =
    analytics.beforeCount + analytics.afterCount + analytics.feedbackCount;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Top Admin Header */}
      <header className="civic-card flex flex-col gap-4 rounded-xl p-6 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p className="swiss-eyebrow text-[#1B6B50]">Administrator Console · Survey & Feedback Analytics</p>
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#1C1F24] sm:text-3xl">
            TAX SAHAY Analytics
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[#6B727C]">
            <span className="break-all text-[#1C1F24]">{user?.email}</span>
            {lastRefreshed && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {new Intl.DateTimeFormat('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  }).format(lastRefreshed)}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="swiss-btn-secondary inline-flex min-h-[42px] items-center justify-center gap-2 px-4 py-2 text-xs font-semibold sm:text-sm"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh Live Data</span>
          </button>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="swiss-tap inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#E6C3C0] bg-[#FBF2F1] px-4 py-2 text-xs font-semibold text-[#7A2721] hover:border-[#A63A32] hover:bg-[#A63A32] hover:text-white sm:text-sm"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#E6C3C0] bg-[#FBF2F1] p-4 text-sm font-medium text-[#7A2721]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8E2F28]" aria-hidden="true" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      {loading && totalSubmissions === 0 ? (
        <div role="status" aria-busy="true" className="space-y-6">
          <span className="sr-only">Loading live Firestore records…</span>

          {/* KPI Strip Shimmer Skeleton */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="civic-card space-y-4 rounded-xl p-5 sm:p-6">
                <div className="swiss-shimmer h-3 w-24" />
                <div className="swiss-shimmer h-9 w-16" />
              </div>
            ))}
          </div>

          {/* 2x2 Chart Cards Shimmer Skeleton */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="civic-card space-y-4 rounded-xl p-5 sm:p-6">
                <div className="space-y-2 border-b border-[#F1EFEA] pb-3">
                  <div className="swiss-shimmer h-2.5 w-20" />
                  <div className="swiss-shimmer h-5 w-48" />
                  <div className="swiss-shimmer h-3 w-64 max-w-full" />
                </div>
                <div className="swiss-shimmer h-[240px] w-full" />
              </div>
            ))}
          </div>

          {/* CSV Export Bar Shimmer Skeleton */}
          <div className="civic-card flex flex-col gap-4 rounded-xl p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="swiss-shimmer h-2.5 w-28" />
              <div className="swiss-shimmer h-5 w-44" />
              <div className="swiss-shimmer h-3 w-72 max-w-full" />
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="swiss-shimmer h-[42px] w-28" />
              <div className="swiss-shimmer h-[42px] w-28" />
              <div className="swiss-shimmer h-[42px] w-32" />
            </div>
          </div>

          {/* Response Explorer Table Shimmer Skeleton */}
          <div className="civic-card space-y-5 rounded-xl p-5 sm:p-6">
            <div className="flex flex-col gap-3 border-b border-[#F1EFEA] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-1.5">
                <div className="swiss-shimmer h-10 w-24" />
                <div className="swiss-shimmer h-10 w-24" />
                <div className="swiss-shimmer h-10 w-28" />
              </div>
              <div className="swiss-shimmer h-10 w-full sm:w-56" />
            </div>
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-3 border-b border-[#F1EFEA] pb-3">
                  <div className="swiss-shimmer col-span-3 h-4 sm:col-span-2" />
                  <div className="swiss-shimmer col-span-2 h-4 sm:col-span-1" />
                  <div className="swiss-shimmer col-span-4 h-4 sm:col-span-3" />
                  <div className="swiss-shimmer col-span-3 h-4 sm:col-span-2" />
                  <div className="swiss-shimmer hidden h-4 sm:col-span-4 sm:block" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Row 1: Civic Bento KPI Strip */}
          <section
            aria-label="Key metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="civic-card rounded-xl p-5 sm:p-6">
              <p className="text-xs font-semibold text-[#6B727C]">Before Surveys</p>
              <p className="mt-2.5 font-mono text-3xl font-semibold tracking-[-0.03em] text-[#0F2744] tabular-nums sm:text-4xl">
                {analytics.beforeCount}
              </p>
            </div>

            <div className="civic-card rounded-xl p-5 sm:p-6">
              <p className="text-xs font-semibold text-[#6B727C]">After Surveys</p>
              <p className="mt-2.5 font-mono text-3xl font-semibold tracking-[-0.03em] text-[#1B6B50] tabular-nums sm:text-4xl">
                {analytics.afterCount}
              </p>
            </div>

            <div className="civic-card rounded-xl p-5 sm:p-6">
              <p className="text-xs font-semibold text-[#6B727C]">Feedback</p>
              <p className="mt-2.5 font-mono text-3xl font-semibold tracking-[-0.03em] text-[#1C1F24] tabular-nums sm:text-4xl">
                {analytics.feedbackCount}
              </p>
            </div>

            <div className="civic-card rounded-xl p-5 sm:p-6">
              <p className="text-xs font-semibold text-[#6B727C]">Awareness Gain</p>
              {analytics.avgBeforeAwareness !== null && analytics.avgAfterAwareness !== null ? (
                <div className="mt-2.5 space-y-1">
                  <p className="font-mono text-xl font-semibold text-[#1C1F24] tabular-nums">
                    {analytics.avgBeforeAwareness}% → {analytics.avgAfterAwareness}%
                  </p>
                  {analytics.awarenessGainDelta !== null && (
                    <p
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        analytics.awarenessGainDelta >= 0 ? 'text-[#1B6B50]' : 'text-[#A63A32]'
                      }`}
                    >
                      {analytics.awarenessGainDelta >= 0 ? '+' : ''}
                      {analytics.awarenessGainDelta} pts
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2.5 font-mono text-3xl font-semibold text-[#D1CCC2] sm:text-4xl">—</p>
              )}
            </div>

            <div className="civic-card rounded-xl p-5 sm:p-6">
              <p className="text-xs font-semibold text-[#6B727C]">Avg Rating</p>
              {analytics.avgFeedbackRating !== null ? (
                <p className="mt-2.5 inline-flex items-baseline gap-1 font-mono text-3xl font-semibold tracking-[-0.03em] text-[#1C1F24] tabular-nums sm:text-4xl">
                  {analytics.avgFeedbackRating.toFixed(1)}
                  <span className="text-sm font-normal text-[#6B727C]">/ 5.0</span>
                </p>
              ) : (
                <p className="mt-2.5 font-mono text-3xl font-semibold text-[#D1CCC2] sm:text-4xl">—</p>
              )}
            </div>
          </section>

          {/* Row 2: Clean Recharts Grid */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="civic-card space-y-4 rounded-xl p-5 sm:p-6">
              <div className="border-b border-[#F1EFEA] pb-3">
                <p className="swiss-eyebrow text-[#0F2744]">01 · Comparison</p>
                <h2 className="mt-1 font-display text-lg font-bold text-[#1C1F24]">
                  Before vs. After Awareness
                </h2>
                <p className="text-xs text-[#6B727C]">
                  Computed strictly from separate before_surveys and after_surveys collections.
                </p>
              </div>
              {analytics.beforeCount === 0 && analytics.afterCount === 0 ? (
                <EmptyChartState message="No before or after survey submissions yet." />
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={comparisonChartData}
                      margin={{ top: 10, right: 12, left: -12, bottom: 8 }}
                    >
                      <CartesianGrid vertical={false} stroke="#E5E2DC" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="metric"
                        axisLine={{ stroke: '#E5E2DC' }}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: '#6B727C', fontFamily: 'IBM Plex Mono' }}
                      />
                      <YAxis
                        domain={[0, 100]}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: '#6B727C', fontFamily: 'IBM Plex Mono' }}
                      />
                      <Tooltip
                        contentStyle={{
                          border: '1px solid #D1CCC2',
                          borderRadius: 8,
                          fontSize: 12,
                          fontFamily: 'IBM Plex Mono',
                          boxShadow: '0 8px 24px -10px rgba(15,23,42,0.18)',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                      <Bar dataKey="Before" fill="#0F2744" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="After" fill="#1B6B50" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="civic-card space-y-4 rounded-xl p-5 sm:p-6">
              <div className="border-b border-[#F1EFEA] pb-3">
                <p className="swiss-eyebrow text-[#0F2744]">02 · Localization</p>
                <h2 className="mt-1 font-display text-lg font-bold text-[#1C1F24]">
                  Submissions by Language
                </h2>
                <p className="text-xs text-[#6B727C]">
                  Across all survey and feedback records ({totalSubmissions} total).
                </p>
              </div>
              {activeLanguageData.length === 0 ? (
                <EmptyChartState message="No language data yet." />
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={activeLanguageData}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={90}
                        paddingAngle={3}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      >
                        {activeLanguageData.map((entry) => (
                          <Cell key={entry.code} fill={LANGUAGE_COLORS[entry.code]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          border: '1px solid #D1CCC2',
                          borderRadius: 8,
                          fontSize: 12,
                          fontFamily: 'IBM Plex Mono',
                          boxShadow: '0 8px 24px -10px rgba(15,23,42,0.18)',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="civic-card space-y-4 rounded-xl p-5 sm:p-6">
              <div className="border-b border-[#F1EFEA] pb-3">
                <p className="swiss-eyebrow text-[#0F2744]">03 · Sentiment</p>
                <h2 className="mt-1 font-display text-lg font-bold text-[#1C1F24]">
                  Feedback Rating Distribution
                </h2>
                <p className="text-xs text-[#6B727C]">
                  Overall resident rating breakdown (1★ to 5★).
                </p>
              </div>
              {analytics.feedbackCount === 0 ? (
                <EmptyChartState message="No feedback submissions yet." />
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.ratingDistribution}
                      margin={{ top: 10, right: 12, left: -12, bottom: 8 }}
                    >
                      <CartesianGrid vertical={false} stroke="#E5E2DC" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="label"
                        axisLine={{ stroke: '#E5E2DC' }}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: '#6B727C', fontFamily: 'IBM Plex Mono' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: '#6B727C', fontFamily: 'IBM Plex Mono' }}
                      />
                      <Tooltip
                        contentStyle={{
                          border: '1px solid #D1CCC2',
                          borderRadius: 8,
                          fontSize: 12,
                          fontFamily: 'IBM Plex Mono',
                          boxShadow: '0 8px 24px -10px rgba(15,23,42,0.18)',
                        }}
                      />
                      <Bar dataKey="count" name="Responses" fill="#0F2744" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="civic-card space-y-4 rounded-xl p-5 sm:p-6">
              <div className="border-b border-[#F1EFEA] pb-3">
                <p className="swiss-eyebrow text-[#0F2744]">04 · Insights</p>
                <h2 className="mt-1 font-display text-lg font-bold text-[#1C1F24]">
                  Challenges (Before) & Most Helpful (After)
                </h2>
                <p className="text-xs text-[#6B727C]">Live distribution from resident choices.</p>
              </div>
              {analytics.beforeCount === 0 && analytics.afterCount === 0 ? (
                <EmptyChartState message="Submit before or after surveys to inspect trends." />
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <p className="swiss-eyebrow mb-2 text-[#0F2744]">Primary Challenges</p>
                    {analytics.beforeCount === 0 ? (
                      <p className="font-mono text-xs text-[#6B727C]">No before surveys yet.</p>
                    ) : (
                      <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={analytics.challengesBreakdown}
                            layout="vertical"
                            margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
                          >
                            <XAxis type="number" allowDecimals={false} hide />
                            <YAxis
                              type="category"
                              dataKey="label"
                              width={116}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 10, fill: '#3C4149' }}
                            />
                            <Tooltip
                              contentStyle={{
                                border: '1px solid #D1CCC2',
                                borderRadius: 8,
                                fontSize: 11,
                                fontFamily: 'IBM Plex Mono',
                              }}
                            />
                            <Bar dataKey="count" fill="#0F2744" radius={[0, 6, 6, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="swiss-eyebrow mb-2 text-[#1B6B50]">Most Helpful</p>
                    {analytics.afterCount === 0 ? (
                      <p className="font-mono text-xs text-[#6B727C]">No after surveys yet.</p>
                    ) : (
                      <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={analytics.helpfulFeaturesBreakdown}
                            layout="vertical"
                            margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
                          >
                            <XAxis type="number" allowDecimals={false} hide />
                            <YAxis
                              type="category"
                              dataKey="label"
                              width={116}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 10, fill: '#3C4149' }}
                            />
                            <Tooltip
                              contentStyle={{
                                border: '1px solid #D1CCC2',
                                borderRadius: 8,
                                fontSize: 11,
                                fontFamily: 'IBM Plex Mono',
                              }}
                            />
                            <Bar dataKey="count" fill="#1B6B50" radius={[0, 6, 6, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Row 3: Separate CSV Export Bar */}
          <section className="civic-card flex flex-col gap-5 rounded-xl p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="swiss-eyebrow text-[#6B727C]">Data Export · UTF-8 BOM</p>
              <h2 className="mt-1 font-display text-lg font-bold text-[#1C1F24]">
                Separate CSV Exports
              </h2>
              <p className="text-xs text-[#6B727C]">
                Each file includes a UTF-8 BOM so Hindi and Kannada scripts display properly in Excel.
              </p>
            </div>
            <div className="flex flex-col flex-wrap gap-2.5 sm:flex-row">
              <button
                type="button"
                disabled={beforeRecords.length === 0}
                onClick={() => exportBeforeSurveysCsv(beforeRecords)}
                title={
                  beforeRecords.length === 0 ? 'No before-awareness records to export' : undefined
                }
                className="swiss-btn-primary inline-flex min-h-[42px] items-center justify-center gap-2 px-4 py-2 text-xs font-semibold sm:text-sm"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Before ({beforeRecords.length})</span>
              </button>

              <button
                type="button"
                disabled={afterRecords.length === 0}
                onClick={() => exportAfterSurveysCsv(afterRecords)}
                title={
                  afterRecords.length === 0 ? 'No after-awareness records to export' : undefined
                }
                className="civic-btn-emerald inline-flex min-h-[42px] items-center justify-center gap-2 px-4 py-2 text-xs font-semibold disabled:opacity-45 sm:text-sm"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>After ({afterRecords.length})</span>
              </button>

              <button
                type="button"
                disabled={feedbackRecords.length === 0}
                onClick={() => exportFeedbackCsv(feedbackRecords)}
                title={feedbackRecords.length === 0 ? 'No feedback records to export' : undefined}
                className="swiss-btn-secondary inline-flex min-h-[42px] items-center justify-center gap-2 px-4 py-2 text-xs font-semibold sm:text-sm"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Feedback ({feedbackRecords.length})</span>
              </button>

              <button
                type="button"
                disabled={reportRecords.length === 0}
                onClick={() => exportIssueReportsCsv(reportRecords)}
                title={reportRecords.length === 0 ? 'No issue reports to export' : undefined}
                className="swiss-btn-secondary inline-flex min-h-[42px] items-center justify-center gap-2 px-4 py-2 text-xs font-semibold sm:text-sm"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Reports ({reportRecords.length})</span>
              </button>
            </div>
          </section>

          {/* Row 4: Strictly Separated Response Explorer */}
          <section className="civic-card space-y-5 rounded-xl p-5 sm:p-6">
            <div className="flex flex-col gap-4 border-b border-[#F1EFEA] pb-4 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="tablist"
                aria-label="Response collections"
                className="inline-flex flex-wrap gap-1 rounded-xl border border-[#E5E2DC] bg-[#F1EFEA] p-1"
              >
                <button
                  role="tab"
                  type="button"
                  aria-selected={activeTab === 'before'}
                  onClick={() => setActiveTab('before')}
                  className={`swiss-tap min-h-[38px] rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold ${
                    activeTab === 'before'
                      ? 'bg-[#0F2744] text-white shadow-xs'
                      : 'text-[#4E545E] hover:bg-white/70 hover:text-[#1C1F24]'
                  }`}
                >
                  Before ({beforeRecords.length})
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={activeTab === 'after'}
                  onClick={() => setActiveTab('after')}
                  className={`swiss-tap min-h-[38px] rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold ${
                    activeTab === 'after'
                      ? 'bg-[#1B6B50] text-white shadow-xs'
                      : 'text-[#4E545E] hover:bg-white/70 hover:text-[#1C1F24]'
                  }`}
                >
                  After ({afterRecords.length})
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={activeTab === 'feedback'}
                  onClick={() => setActiveTab('feedback')}
                  className={`swiss-tap min-h-[38px] rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold ${
                    activeTab === 'feedback'
                      ? 'bg-[#1C1F24] text-white shadow-xs'
                      : 'text-[#4E545E] hover:bg-white/70 hover:text-[#1C1F24]'
                  }`}
                >
                  Feedback ({feedbackRecords.length})
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={activeTab === 'reports'}
                  onClick={() => setActiveTab('reports')}
                  className={`swiss-tap min-h-[38px] rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold ${
                    activeTab === 'reports'
                      ? 'bg-[#7A2721] text-white shadow-xs'
                      : 'text-[#4E545E] hover:bg-white/70 hover:text-[#1C1F24]'
                  }`}
                >
                  Reports ({reportRecords.length})
                </button>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div
                  role="group"
                  aria-label="Filter by language"
                  className="inline-flex gap-1 self-start rounded-xl border border-[#E5E2DC] bg-[#F1EFEA] p-1"
                >
                  {(['all', 'en', 'hi', 'kn'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      aria-pressed={langFilter === code}
                      onClick={() => setLangFilter(code)}
                      className={`swiss-tap min-h-[36px] rounded-lg px-3 font-mono text-xs font-semibold ${
                        langFilter === code
                          ? 'bg-white text-[#1C1F24] shadow-xs'
                          : 'text-[#6B727C] hover:text-[#1C1F24]'
                      }`}
                    >
                      {code === 'all' ? 'All' : LANG_LABEL[code]}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A857C]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ward or answer…"
                    aria-label="Search responses"
                    className="swiss-input min-h-[42px] w-full py-2 pl-9 pr-3 text-sm text-[#1C1F24] placeholder:text-[#8A857C] sm:w-56"
                  />
                </div>
              </div>
            </div>

            {/* BEFORE TAB */}
            {activeTab === 'before' && (
              <>
                {filteredBefore.length === 0 ? (
                  <EmptyChartState message="No before-awareness responses match the current view." />
                ) : (
                  <>
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-[#E5E2DC] text-[11px] font-semibold text-[#6B727C]">
                          <tr>
                            <th className="py-2.5 pr-4">Submitted</th>
                            <th className="py-2.5 pr-4">Lang</th>
                            <th className="py-2.5 pr-4">Ward / Area</th>
                            <th className="py-2.5 pr-4 text-right">Score</th>
                            <th className="py-2.5 pr-4">Knows Tax</th>
                            <th className="py-2.5 pr-4">Knows Portal</th>
                            <th className="py-2.5 pr-4 text-right">Confidence</th>
                            <th className="py-2.5 pr-4">Docs</th>
                            <th className="py-2.5">Challenge</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EFEA] text-[#3C4149]">
                          {filteredBefore.map((r) => (
                            <tr key={r.id} className="hover:bg-[#FAF9F6]">
                              <td className="whitespace-nowrap py-2.5 pr-4 font-mono text-xs text-[#6B727C] tabular-nums">
                                {formatRecordDate(r)}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                                {LANG_LABEL[r.language]}
                              </td>
                              <td className="py-2.5 pr-4">{r.wardOrArea || '—'}</td>
                              <td className="py-2.5 pr-4 text-right font-mono font-semibold text-[#0F2744] tabular-nums">
                                {r.awarenessScore}
                              </td>
                              <td className="py-2.5 pr-4">{r.answers?.knowsHouseTax ?? '—'}</td>
                              <td className="py-2.5 pr-4">{r.answers?.knowsOfficialPortal ?? '—'}</td>
                              <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                                {r.answers?.confidenceLevel ?? '—'}/5
                              </td>
                              <td className="py-2.5 pr-4">
                                {r.answers?.knowsRequiredDocuments ?? '—'}
                              </td>
                              <td className="py-2.5">{r.answers?.primaryChallenge ?? '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-3 md:hidden">
                      {filteredBefore.map((r) => (
                        <article key={r.id} className="space-y-2 rounded-xl border border-[#E5E2DC] bg-[#F5F3EE] p-4 text-sm">
                          <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#6B727C]">
                            <span>{formatRecordDate(r)}</span>
                            <span className="font-semibold text-[#0F2744]">
                              {LANG_LABEL[r.language]} · {r.awarenessScore}
                            </span>
                          </div>
                          <p className="font-semibold text-[#1C1F24]">
                            Ward: {r.wardOrArea || '—'}
                          </p>
                          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-[#6B727C]">
                            <div>
                              <dt className="font-mono text-[10px] uppercase">Knows Tax</dt>
                              <dd className="text-[#1C1F24]">{r.answers?.knowsHouseTax ?? '—'}</dd>
                            </div>
                            <div>
                              <dt className="font-mono text-[10px] uppercase">Knows Portal</dt>
                              <dd className="text-[#1C1F24]">
                                {r.answers?.knowsOfficialPortal ?? '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-mono text-[10px] uppercase">Confidence</dt>
                              <dd className="font-mono text-[#1C1F24]">
                                {r.answers?.confidenceLevel ?? '—'}/5
                              </dd>
                            </div>
                            <div>
                              <dt className="font-mono text-[10px] uppercase">Docs Known</dt>
                              <dd className="text-[#1C1F24]">
                                {r.answers?.knowsRequiredDocuments ?? '—'}
                              </dd>
                            </div>
                            <div className="col-span-2">
                              <dt className="font-mono text-[10px] uppercase">Primary Challenge</dt>
                              <dd className="text-[#1C1F24]">
                                {r.answers?.primaryChallenge ?? '—'}
                              </dd>
                            </div>
                          </dl>
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {/* AFTER TAB */}
            {activeTab === 'after' && (
              <>
                {filteredAfter.length === 0 ? (
                  <EmptyChartState message="No after-awareness responses match the current view." />
                ) : (
                  <>
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-[#E5E2DC] text-[11px] font-semibold text-[#6B727C]">
                          <tr>
                            <th className="py-2.5 pr-4">Submitted</th>
                            <th className="py-2.5 pr-4">Lang</th>
                            <th className="py-2.5 pr-4">Ward / Area</th>
                            <th className="py-2.5 pr-4 text-right">Score</th>
                            <th className="py-2.5 pr-4">Understands</th>
                            <th className="py-2.5 pr-4">Knows Portal</th>
                            <th className="py-2.5 pr-4">Will Use</th>
                            <th className="py-2.5 pr-4 text-right">Confidence</th>
                            <th className="py-2.5">Most Helpful</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EFEA] text-[#3C4149]">
                          {filteredAfter.map((r) => (
                            <tr key={r.id} className="hover:bg-[#FAF9F6]">
                              <td className="whitespace-nowrap py-2.5 pr-4 font-mono text-xs text-[#6B727C] tabular-nums">
                                {formatRecordDate(r)}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                                {LANG_LABEL[r.language]}
                              </td>
                              <td className="py-2.5 pr-4">{r.wardOrArea || '—'}</td>
                              <td className="py-2.5 pr-4 text-right font-mono font-semibold text-[#1B6B50] tabular-nums">
                                {r.awarenessScore}
                              </td>
                              <td className="py-2.5 pr-4">
                                {r.answers?.understandsHouseTaxNow ?? '—'}
                              </td>
                              <td className="py-2.5 pr-4">
                                {r.answers?.knowsOfficialPortalNow ?? '—'}
                              </td>
                              <td className="py-2.5 pr-4">
                                {r.answers?.willUseOfficialPortal ?? '—'}
                              </td>
                              <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                                {r.answers?.confidenceLevelAfter ?? '—'}/5
                              </td>
                              <td className="py-2.5">{r.answers?.mostHelpfulFeature ?? '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-3 md:hidden">
                      {filteredAfter.map((r) => (
                        <article key={r.id} className="space-y-2 rounded-xl border border-[#E5E2DC] bg-[#F5F3EE] p-4 text-sm">
                          <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#6B727C]">
                            <span>{formatRecordDate(r)}</span>
                            <span className="font-semibold text-[#1B6B50]">
                              {LANG_LABEL[r.language]} · {r.awarenessScore}
                            </span>
                          </div>
                          <p className="font-semibold text-[#1C1F24]">
                            Ward: {r.wardOrArea || '—'}
                          </p>
                          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-[#6B727C]">
                            <div>
                              <dt className="font-mono text-[10px] uppercase">Understands</dt>
                              <dd className="text-[#1C1F24]">
                                {r.answers?.understandsHouseTaxNow ?? '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-mono text-[10px] uppercase">Knows Portal</dt>
                              <dd className="text-[#1C1F24]">
                                {r.answers?.knowsOfficialPortalNow ?? '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-mono text-[10px] uppercase">Will Use</dt>
                              <dd className="text-[#1C1F24]">
                                {r.answers?.willUseOfficialPortal ?? '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-mono text-[10px] uppercase">Confidence</dt>
                              <dd className="font-mono text-[#1C1F24]">
                                {r.answers?.confidenceLevelAfter ?? '—'}/5
                              </dd>
                            </div>
                            <div className="col-span-2">
                              <dt className="font-mono text-[10px] uppercase">Most Helpful</dt>
                              <dd className="text-[#1C1F24]">
                                {r.answers?.mostHelpfulFeature ?? '—'}
                              </dd>
                            </div>
                          </dl>
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {/* FEEDBACK TAB */}
            {activeTab === 'feedback' && (
              <>
                {filteredFeedback.length === 0 ? (
                  <EmptyChartState message="No feedback entries match the current view." />
                ) : (
                  <>
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-[#E5E2DC] text-[11px] font-semibold text-[#6B727C]">
                          <tr>
                            <th className="py-2.5 pr-4">Submitted</th>
                            <th className="py-2.5 pr-4">Lang</th>
                            <th className="py-2.5 pr-4">Name</th>
                            <th className="py-2.5 pr-4">Ward</th>
                            <th className="py-2.5 pr-4 text-right">Overall</th>
                            <th className="py-2.5 pr-4 text-right">Clarity</th>
                            <th className="py-2.5 pr-4">Ease</th>
                            <th className="py-2.5">Suggestions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EFEA] text-[#3C4149]">
                          {filteredFeedback.map((r) => (
                            <tr key={r.id} className="hover:bg-[#FAF9F6]">
                              <td className="whitespace-nowrap py-2.5 pr-4 font-mono text-xs text-[#6B727C] tabular-nums">
                                {formatRecordDate(r)}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                                {LANG_LABEL[r.language]}
                              </td>
                              <td className="py-2.5 pr-4">{r.name || 'Anonymous'}</td>
                              <td className="py-2.5 pr-4">{r.wardOrArea || '—'}</td>
                              <td className="whitespace-nowrap py-2.5 pr-4 text-right font-mono tabular-nums">
                                <span className="inline-flex items-center justify-end gap-1 text-xs font-semibold text-[#8C5A16]">
                                  <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                                  {r.overallRating}/5
                                </span>
                              </td>
                              <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                                {r.languageClarityRating}/5
                              </td>
                              <td className="py-2.5 pr-4">{r.easeOfUnderstanding}</td>
                              <td className="max-w-xs break-words py-2.5">{r.suggestions}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-3 md:hidden">
                      {filteredFeedback.map((r) => (
                        <article key={r.id} className="space-y-2 rounded-xl border border-[#E5E2DC] bg-[#F5F3EE] p-4 text-sm">
                          <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#6B727C]">
                            <span>{formatRecordDate(r)}</span>
                            <span className="font-semibold text-[#8C5A16]">
                              {LANG_LABEL[r.language]} · ★ {r.overallRating}/5
                            </span>
                          </div>
                          <p className="font-semibold text-[#1C1F24]">
                            {r.name || 'Anonymous'} · {r.wardOrArea || '—'}
                          </p>
                          <p className="font-mono text-[11px] text-[#6B727C]">
                            Ease: {r.easeOfUnderstanding} · Clarity: {r.languageClarityRating}/5
                          </p>
                          <p className="break-words text-sm leading-relaxed text-[#3C4149]">
                            {r.suggestions}
                          </p>
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {/* REPORTS TAB */}
            {activeTab === 'reports' && (
              <>
                {filteredReports.length === 0 ? (
                  <EmptyChartState message="No visitor-submitted issue reports match the current view." />
                ) : (
                  <>
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-[#E5E2DC] text-[11px] font-semibold text-[#6B727C]">
                          <tr>
                            <th className="py-2.5 pr-4">Submitted</th>
                            <th className="py-2.5 pr-4">Lang</th>
                            <th className="py-2.5 pr-4">Section</th>
                            <th className="py-2.5 pr-4">Type</th>
                            <th className="py-2.5 pr-4">Description</th>
                            <th className="py-2.5">Reference</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EFEA] text-[#3C4149]">
                          {filteredReports.map((r) => (
                            <tr key={r.id} className="hover:bg-[#FAF9F6]">
                              <td className="whitespace-nowrap py-2.5 pr-4 font-mono text-xs text-[#6B727C] tabular-nums">
                                {formatRecordDate(r)}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                                {LANG_LABEL[r.language]}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs">{r.pageOrSection}</td>
                              <td className="py-2.5 pr-4 text-xs font-medium text-[#7A2721]">
                                {r.issueType}
                              </td>
                              <td className="max-w-sm break-words py-2.5 pr-4">{r.description}</td>
                              <td className="max-w-xs truncate py-2.5 font-mono text-xs text-[#0F2744]">
                                {r.referenceUrl ? (
                                  <a
                                    href={r.referenceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="underline hover:text-[#0B1E36]"
                                  >
                                    {r.referenceUrl}
                                  </a>
                                ) : (
                                  '—'
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-3 md:hidden">
                      {filteredReports.map((r) => (
                        <article
                          key={r.id}
                          className="space-y-2 rounded-xl border border-[#E5E2DC] bg-[#F5F3EE] p-4 text-sm"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#6B727C]">
                            <span>{formatRecordDate(r)}</span>
                            <span className="font-semibold text-[#7A2721]">
                              {LANG_LABEL[r.language]} · {r.issueType}
                            </span>
                          </div>
                          <p className="font-mono text-xs text-[#4E545E]">
                            Section: {r.pageOrSection}
                          </p>
                          <p className="break-words text-sm leading-relaxed text-[#1C1F24]">
                            {r.description}
                          </p>
                          {r.referenceUrl && (
                            <a
                              href={r.referenceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block truncate font-mono text-xs text-[#0F2744] underline"
                            >
                              {r.referenceUrl}
                            </a>
                          )}
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
