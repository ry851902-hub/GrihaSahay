import type {
  AnnouncementCategory,
  LocalizedText,
  OfficialAnnouncementRecord,
} from '../types/models';

const OFFICIAL_HOST_REGEX = /^([a-z0-9-]+\.)+(gov|nic)\.in$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const VALID_CATEGORIES = new Set<AnnouncementCategory>([
  'portal_update',
  'tax_notice',
  'rebate_scheme',
  'civic_alert',
  'general',
]);

export function normalizeUrlForComparison(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.replace(/\/+$/, '') || '';
    return `https://${hostname}${pathname}`;
  } catch {
    return null;
  }
}

export function isOfficialGovUrl(rawUrl: string): boolean {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const hostname = parsed.hostname.toLowerCase();
    return OFFICIAL_HOST_REGEX.test(hostname);
  } catch {
    return false;
  }
}

export function isValidIsoDate(rawDate: string): boolean {
  if (typeof rawDate !== 'string' || !ISO_DATE_REGEX.test(rawDate.trim())) {
    return false;
  }
  const [y, m, d] = rawDate.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function isRecentEnoughDate(
  isoDate: string,
  nowMs: number = Date.now(),
  maxAgeDays: number = 730
): boolean {
  if (!isValidIsoDate(isoDate)) return false;
  const parsedMs = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsedMs)) return false;
  const oneDayMs = 86_400_000;
  // Allow +1 day slack for IST vs UTC
  if (parsedMs > nowMs + oneDayMs) return false;
  return nowMs - parsedMs <= maxAgeDays * oneDayMs;
}

export function buildAnnouncementDedupeKey(sourceUrl: string, titleEn: string): string {
  const normUrl = normalizeUrlForComparison(sourceUrl) || sourceUrl.trim().toLowerCase();
  const normTitle = titleEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .slice(0, 80);
  return `${normUrl}::${normTitle}`;
}

export function createAnnouncementId(dedupeKey: string): string {
  let hash = 2166136261;
  for (let i = 0; i < dedupeKey.length; i += 1) {
    hash ^= dedupeKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `ann_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function cleanLocalizedText(raw: unknown, maxLen: number): LocalizedText | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const en = typeof obj.en === 'string' ? obj.en.trim().slice(0, maxLen) : '';
  const hi = typeof obj.hi === 'string' ? obj.hi.trim().slice(0, maxLen) : '';
  const kn = typeof obj.kn === 'string' ? obj.kn.trim().slice(0, maxLen) : '';
  if (!en) return null;
  return {
    en,
    hi: hi || en,
    kn: kn || en,
  };
}

export function extractCitedUrlsFromAnnotations(
  outputs: unknown
): string[] {
  const urls = new Set<string>();
  if (!Array.isArray(outputs)) return [];
  for (const item of outputs) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Record<string, unknown>;
    if (entry.type === 'google_search_result' && Array.isArray(entry.result)) {
      for (const res of entry.result) {
        if (!res || typeof res !== 'object') continue;
        const r = res as Record<string, unknown>;
        if (typeof r.url === 'string' && r.url.trim()) {
          urls.add(r.url.trim());
        }
      }
    }
    if (!Array.isArray(entry.content)) continue;
    for (const part of entry.content) {
      if (!part || typeof part !== 'object') continue;
      const annotations = (part as Record<string, unknown>).annotations;
      if (!Array.isArray(annotations)) continue;
      for (const ann of annotations) {
        if (!ann || typeof ann !== 'object') continue;
        const a = ann as Record<string, unknown>;
        if (a.type === 'url_citation' && typeof a.url === 'string' && a.url.trim()) {
          urls.add(a.url.trim());
        }
      }
    }
  }
  return Array.from(urls);
}

export function isUrlGroundedInCitations(
  candidateUrl: string,
  citedUrls: readonly string[]
): boolean {
  const normCandidate = normalizeUrlForComparison(candidateUrl);
  if (!normCandidate) return false;
  let candidateOrigin = '';
  try {
    candidateOrigin = new URL(normCandidate).origin;
  } catch {
    return false;
  }

  for (const cited of citedUrls) {
    const normCited = normalizeUrlForComparison(cited);
    if (!normCited) continue;
    if (normCited === normCandidate) return true;
    // Also permit exact official portal root match when Google grounds a deeper page on the same official origin
    try {
      const citedUrl = new URL(normCited);
      if (
        citedUrl.origin === candidateOrigin &&
        normCited.startsWith(normCandidate)
      ) {
        return true;
      }
    } catch {
      continue;
    }
  }
  return false;
}

export function parseJsonArrayFromModelText(rawText: string): unknown[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate) as unknown;
    if (Array.isArray(parsed)) return parsed;
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray((parsed as Record<string, unknown>).announcements)
    ) {
      return (parsed as Record<string, unknown>).announcements as unknown[];
    }
    return [];
  } catch {
    const start = candidate.indexOf('[');
    const end = candidate.lastIndexOf(']');
    if (start >= 0 && end > start) {
      try {
        const sliced = JSON.parse(candidate.slice(start, end + 1)) as unknown;
        return Array.isArray(sliced) ? sliced : [];
      } catch {
        return [];
      }
    }
    return [];
  }
}

export interface ValidateAnnouncementsOptions {
  rawItems: unknown[];
  citedUrls: readonly string[];
  existingDedupeKeys?: ReadonlySet<string>;
  verifiedAtIso?: string;
  nowMs?: number;
  maxAgeDays?: number;
}

export function validateAndFilterAnnouncements(
  options: ValidateAnnouncementsOptions
): OfficialAnnouncementRecord[] {
  const verifiedAtIso = options.verifiedAtIso ?? new Date().toISOString();
  const nowMs = options.nowMs ?? Date.now();
  const maxAgeDays = options.maxAgeDays ?? 730;
  const seenKeys = new Set<string>(options.existingDedupeKeys ?? []);
  const results: OfficialAnnouncementRecord[] = [];

  for (const item of options.rawItems) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;

    const sourceUrl = typeof obj.sourceUrl === 'string' ? obj.sourceUrl.trim() : '';
    if (!isOfficialGovUrl(sourceUrl)) continue;
    if (!isUrlGroundedInCitations(sourceUrl, options.citedUrls)) continue;

    const publishedDate =
      typeof obj.publishedDate === 'string' ? obj.publishedDate.trim() : '';
    if (!isRecentEnoughDate(publishedDate, nowMs, maxAgeDays)) continue;

    const title = cleanLocalizedText(obj.title, 180);
    const summary = cleanLocalizedText(obj.summary, 420);
    if (!title || !summary) continue;

    const sourceName =
      typeof obj.sourceName === 'string' && obj.sourceName.trim()
        ? obj.sourceName.trim().slice(0, 120)
        : new URL(sourceUrl).hostname;

    const rawCategory =
      typeof obj.category === 'string' ? (obj.category as AnnouncementCategory) : 'general';
    const category: AnnouncementCategory = VALID_CATEGORIES.has(rawCategory)
      ? rawCategory
      : 'general';

    const dedupeKey = buildAnnouncementDedupeKey(sourceUrl, title.en);
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    results.push({
      id: createAnnouncementId(dedupeKey),
      title,
      summary,
      sourceName,
      sourceUrl,
      publishedDate,
      verifiedAtIso,
      verified: true,
      dedupeKey,
      category,
    });
  }

  return results.sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
}
