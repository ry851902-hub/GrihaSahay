import { useEffect, useState } from 'react';
import { ArrowUpRight, Flag, RefreshCw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { useLanguage } from '../contexts/LanguageContext';
import {
  fetchVerifiedAnnouncements,
  refreshVerifiedAnnouncements,
  type AnnouncementsFetchResult,
} from '../services/announcementsService';
import { isOfficialGovUrl } from '../utils/announcementValidation';

interface AnnouncementsProps {
  onOpenPortalModal: () => void;
}

function formatIsoDisplay(iso: string | null, lang: string): string {
  if (!iso) return '—';
  const dt = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const locale = lang === 'hi' ? 'hi-IN' : lang === 'kn' ? 'kn-IN' : 'en-IN';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function Announcements({ onOpenPortalModal }: AnnouncementsProps) {
  const { language, t } = useLanguage();
  const [data, setData] = useState<AnnouncementsFetchResult>({
    announcements: [],
    lastCheckedAt: null,
    source: 'none',
    sourceStatus: 'empty',
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchVerifiedAnnouncements()
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    setRefreshError(null);
    try {
      const updated = await refreshVerifiedAnnouncements();
      setData(updated);
    } catch {
      setRefreshError(t.announcements.refreshError);
    } finally {
      setRefreshing(false);
    }
  };

  const safeAnnouncements = data.announcements.filter(
    (item) => item.verified && isOfficialGovUrl(item.sourceUrl)
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <DisclaimerBanner />

      <header className="flex flex-col gap-5 border-b border-[#1C1F24] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1B6B50]">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.announcements.verifiedBadge}</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24] sm:text-[2rem]">
            {t.announcements.pageTitle}
          </h1>
          <p className="max-w-[62ch] text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]">
            {t.announcements.pageSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing || loading}
          data-testid="announcements-refresh-btn"
          className="swiss-btn-secondary inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 px-4 py-2 text-sm font-semibold"
        >
          <RefreshCw
            className={`h-4 w-4 shrink-0 ${refreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>
            {refreshing ? t.announcements.refreshingButton : t.announcements.refreshButton}
          </span>
        </button>
      </header>

      {data.lastCheckedAt && (
        <p className="font-mono text-xs text-[#6B727C] tabular-nums">
          {t.announcements.lastCheckedLabel}: {formatIsoDisplay(data.lastCheckedAt, language)}
        </p>
      )}

      {data.sourceStatus === 'cached_fallback' && safeAnnouncements.length > 0 && (
        <div
          role="status"
          className="rounded-lg border border-[#E5D2AF] bg-[#FAF4E8] px-4 py-3 text-sm text-[#5C3A0E]"
        >
          {t.announcements.cacheNotice}
        </div>
      )}

      {refreshError && (
        <div
          role="alert"
          className="rounded-lg border border-[#E6C3C0] bg-[#FBF2F1] px-4 py-3 text-sm text-[#7A2721]"
        >
          {refreshError}
        </div>
      )}

      {loading ? (
        <div className="divide-y divide-[#E5E2DC] border-b border-[#E5E2DC]" aria-busy="true" aria-label={t.common.loading}>
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="grid grid-cols-1 gap-4 py-6 md:grid-cols-12">
              <div className="space-y-2 md:col-span-3">
                <div className="swiss-shimmer h-3.5 w-24" />
                <div className="swiss-shimmer h-3.5 w-20" />
              </div>
              <div className="space-y-2 md:col-span-7">
                <div className="swiss-shimmer h-5 w-3/4" />
                <div className="swiss-shimmer h-4 w-full" />
              </div>
              <div className="md:col-span-2 md:flex md:justify-end">
                <div className="swiss-shimmer h-4 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : safeAnnouncements.length === 0 ? (
        <section className="civic-card space-y-4 p-8 text-center sm:p-12">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#EDF6F2] text-[#1B6B50]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#1C1F24]">
            {t.announcements.emptyTitle}
          </h2>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#4E545E]">
            {t.announcements.emptyBody}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenPortalModal}
              className="civic-btn-emerald inline-flex min-h-[44px] items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold"
            >
              <span>{t.announcements.emptyCta}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : (
        <div className="divide-y divide-[#E5E2DC] border-b border-[#E5E2DC]">
          {safeAnnouncements.map((item) => (
            <article
              key={item.id}
              data-testid="verified-announcement-card"
              className="grid grid-cols-1 gap-4 py-6 md:grid-cols-12 md:items-start md:gap-8"
            >
              <div className="flex flex-wrap items-center gap-3 md:col-span-3 md:flex-col md:items-start md:gap-1.5">
                <time className="font-mono text-xs font-medium text-[#1C1F24] tabular-nums">
                  {formatIsoDisplay(item.publishedDate, language)}
                </time>
                <span className="text-xs font-semibold text-[#1B6B50]">
                  {t.announcements.categories[item.category]}
                </span>
                {item.verifiedAtIso && (
                  <span className="font-mono text-[11px] text-[#6B727C] tabular-nums">
                    {t.announcements.verifiedOnLabel}: {formatIsoDisplay(item.verifiedAtIso, language)}
                  </span>
                )}
              </div>

              <div className="space-y-2 md:col-span-7">
                <h2 className="font-display text-lg font-semibold leading-snug text-[#1C1F24] sm:text-[19px]">
                  {item.title[language] || item.title.en}
                </h2>
                <p className="max-w-[65ch] text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]">
                  {item.summary[language] || item.summary.en}
                </p>
                <p className="text-xs font-medium text-[#6B727C]">{item.sourceName}</p>
              </div>

              <div className="md:col-span-2 md:flex md:justify-end">
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-[#0F2744] hover:underline hover:underline-offset-4"
                >
                  <span>{t.announcements.officialSourceLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-6">
        <h2 className="font-display text-sm font-bold text-[#1C1F24]">
          {t.announcements.automationNoteTitle}
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#4E545E]">
          {t.announcements.automationNoteText}
        </p>
        <div className="mt-4">
          <Link
            to="/report"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2744] hover:underline hover:underline-offset-4"
          >
            <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.announcements.reportOutdatedLink}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
