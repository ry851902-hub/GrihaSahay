import {
  collection,
  getDocs,
  limit,
  query,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/firebase';
import type { AnnouncementCategory, OfficialAnnouncementRecord } from '../types/models';
import { isOfficialGovUrl, isValidIsoDate } from '../utils/announcementValidation';

export interface AnnouncementsFetchResult {
  announcements: OfficialAnnouncementRecord[];
  lastCheckedAt: string | null;
  source: 'firestore' | 'server_api' | 'none';
  sourceStatus: 'live' | 'cached_fallback' | 'empty';
}

const VALID_CATEGORIES = new Set<AnnouncementCategory>([
  'portal_update',
  'tax_notice',
  'rebate_scheme',
  'civic_alert',
  'general',
]);

function mapAnnouncementDoc(
  snap: QueryDocumentSnapshot<DocumentData>
): OfficialAnnouncementRecord | null {
  const data = snap.data();
  if (data.verified !== true) return null;

  const sourceUrl = typeof data.sourceUrl === 'string' ? data.sourceUrl.trim() : '';
  if (!isOfficialGovUrl(sourceUrl)) return null;

  const publishedDate = typeof data.publishedDate === 'string' ? data.publishedDate.trim() : '';
  if (!isValidIsoDate(publishedDate)) return null;

  const titleObj = data.title as Record<string, unknown> | undefined;
  const summaryObj = data.summary as Record<string, unknown> | undefined;
  const titleEn = typeof titleObj?.en === 'string' ? titleObj.en.trim() : '';
  const summaryEn = typeof summaryObj?.en === 'string' ? summaryObj.en.trim() : '';
  if (!titleEn || !summaryEn) return null;

  const rawCat = typeof data.category === 'string' ? (data.category as AnnouncementCategory) : 'general';
  return {
    id: snap.id,
    title: {
      en: titleEn,
      hi: typeof titleObj?.hi === 'string' && titleObj.hi.trim() ? titleObj.hi.trim() : titleEn,
      kn: typeof titleObj?.kn === 'string' && titleObj.kn.trim() ? titleObj.kn.trim() : titleEn,
    },
    summary: {
      en: summaryEn,
      hi: typeof summaryObj?.hi === 'string' && summaryObj.hi.trim() ? summaryObj.hi.trim() : summaryEn,
      kn: typeof summaryObj?.kn === 'string' && summaryObj.kn.trim() ? summaryObj.kn.trim() : summaryEn,
    },
    sourceName: typeof data.sourceName === 'string' && data.sourceName.trim() ? data.sourceName.trim() : 'Official Portal',
    sourceUrl,
    publishedDate,
    verifiedAtIso: typeof data.verifiedAtIso === 'string' ? data.verifiedAtIso : '',
    verified: true,
    dedupeKey: typeof data.dedupeKey === 'string' ? data.dedupeKey : snap.id,
    category: VALID_CATEGORIES.has(rawCat) ? rawCat : 'general',
  };
}

export async function fetchVerifiedAnnouncements(): Promise<AnnouncementsFetchResult> {
  // 1. Prefer verified announcements published to Cloud Firestore (by scheduled Cloud Functions)
  if (isFirebaseConfigured && db) {
    try {
      const q = query(
        collection(db, 'announcements'),
        where('verified', '==', true),
        limit(20)
      );
      const snapshot = await getDocs(q);
      const records = snapshot.docs
        .map(mapAnnouncementDoc)
        .filter((item): item is OfficialAnnouncementRecord => item !== null)
        .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
      if (records.length > 0) {
        return {
          announcements: records,
          lastCheckedAt: records[0]?.verifiedAtIso || null,
          source: 'firestore',
          sourceStatus: 'live',
        };
      }
    } catch {
      // Quietly fall back to the grounded Express endpoint if collection is empty or unreachable
    }
  }

  // 2. Fall back to the Express backend's Google Search-grounded verified announcements endpoint
  try {
    const res = await fetch('/api/announcements');
    if (res.ok) {
      const data = (await res.json()) as {
        announcements?: OfficialAnnouncementRecord[];
        lastCheckedAt?: string | null;
        sourceStatus?: 'live' | 'cached_fallback' | 'empty';
      };
      const verified = Array.isArray(data.announcements)
        ? data.announcements.filter(
            (item) =>
              item &&
              item.verified === true &&
              isOfficialGovUrl(item.sourceUrl) &&
              isValidIsoDate(item.publishedDate)
          )
        : [];
      return {
        announcements: verified,
        lastCheckedAt: typeof data.lastCheckedAt === 'string' ? data.lastCheckedAt : null,
        source: 'server_api',
        sourceStatus: data.sourceStatus ?? (verified.length > 0 ? 'live' : 'empty'),
      };
    }
  } catch {
    // Never invent placeholder announcements when network or backend is unavailable
  }

  return {
    announcements: [],
    lastCheckedAt: null,
    source: 'none',
    sourceStatus: 'empty',
  };
}

export async function refreshVerifiedAnnouncements(): Promise<AnnouncementsFetchResult> {
  const res = await fetch('/api/announcements/refresh', { method: 'POST' });
  if (!res.ok) {
    throw new Error('Unable to check official sources right now.');
  }
  const data = (await res.json()) as {
    announcements?: OfficialAnnouncementRecord[];
    lastCheckedAt?: string | null;
    sourceStatus?: 'live' | 'cached_fallback' | 'empty';
  };
  const verified = Array.isArray(data.announcements)
    ? data.announcements.filter(
        (item) =>
          item &&
          item.verified === true &&
          isOfficialGovUrl(item.sourceUrl) &&
          isValidIsoDate(item.publishedDate)
      )
    : [];
  return {
    announcements: verified,
    lastCheckedAt: typeof data.lastCheckedAt === 'string' ? data.lastCheckedAt : null,
    source: 'server_api',
    sourceStatus: data.sourceStatus ?? (verified.length > 0 ? 'live' : 'empty'),
  };
}
