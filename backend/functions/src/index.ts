/**
 * Cloud Functions (v2) for TAX SAHAY.
 *
 * Includes:
 * 1. auditBeforeSurveyScore: Recomputes awarenessScore server-side on Before Survey creation.
 * 2. syncVerifiedTaxAnnouncements: Scheduled daily job (onSchedule) that uses Gemini with
 *    Google Search grounding to find, strictly verify against official .gov.in / .nic.in
 *    citations, deduplicate, and publish BBMP / Karnataka house-tax announcements to
 *    Cloud Firestore (/announcements/{docId}).
 *
 * NOTE: Deploying Firebase Cloud Functions v2 (including scheduled jobs) requires the
 * Firebase Blaze (pay-as-you-go) plan and configuring the GEMINI_API_KEY secret:
 *   firebase functions:secrets:set GEMINI_API_KEY
 *   firebase deploy --only functions
 *
 * On Starter/Spark projects without Blaze, the web app uses the Express backend's grounded
 * GET /api/announcements endpoint automatically so residents still receive verified updates.
 */
import * as admin from 'firebase-admin';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { GoogleGenAI } from '@google/genai';

admin.initializeApp();

const OFFICIAL_HOST_REGEX = /^([a-z0-9-]+\.)+(gov|nic)\.in$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_CATEGORIES = new Set([
  'portal_update',
  'tax_notice',
  'rebate_scheme',
  'civic_alert',
  'general',
]);

function normalizeUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
    return `https://${parsed.hostname.toLowerCase()}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

function isOfficialGovUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.protocol === 'https:' &&
      !parsed.username &&
      !parsed.password &&
      OFFICIAL_HOST_REGEX.test(parsed.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

function isRecentIsoDate(rawDate: string, nowMs: number): boolean {
  if (!ISO_DATE_REGEX.test(rawDate.trim())) return false;
  const [y, m, d] = rawDate.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return false;
  }
  const parsedMs = dt.getTime();
  const oneDayMs = 86_400_000;
  return parsedMs <= nowMs + oneDayMs && nowMs - parsedMs <= 730 * oneDayMs;
}

function buildDedupeKey(sourceUrl: string, titleEn: string): string {
  const normUrl = normalizeUrl(sourceUrl) || sourceUrl.trim().toLowerCase();
  const normTitle = titleEn.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 80);
  return `${normUrl}::${normTitle}`;
}

function createId(dedupeKey: string): string {
  let hash = 2166136261;
  for (let i = 0; i < dedupeKey.length; i += 1) {
    hash ^= dedupeKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `ann_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

const computeScore = (
  knowsTax: string,
  knowsPortal: string,
  knowsDocs: string,
  confidence: number
): number => {
  const taxPts = knowsTax === 'yes' ? 25 : knowsTax === 'somewhat' ? 12 : 0;
  const portalPts = knowsPortal === 'yes' ? 25 : 0;
  const docsPts = knowsDocs === 'yes' ? 25 : knowsDocs === 'somewhat' ? 12 : 0;
  const confPts = Math.max(0, Math.min(25, Math.round(((confidence - 1) / 4) * 25)));
  return Math.max(0, Math.min(100, taxPts + portalPts + docsPts + confPts));
};

export const auditBeforeSurveyScore = onDocumentCreated(
  'before_surveys/{docId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const data = snap.data();
    const a = data.answers;
    if (!a) return;
    const serverScore = computeScore(
      a.knowsHouseTax,
      a.knowsOfficialPortal,
      a.knowsRequiredDocuments,
      Number(a.confidenceLevel || 1)
    );
    if (data.awarenessScore !== serverScore) {
      await snap.ref.set({ awarenessScore: serverScore }, { merge: true });
    }
  }
);

export const syncVerifiedTaxAnnouncements = onSchedule(
  {
    schedule: 'every 24 hours',
    timeZone: 'Asia/Kolkata',
    secrets: ['GEMINI_API_KEY'],
    retryCount: 1,
  },
  async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY secret missing; retaining existing verified announcements.');
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const today = new Date().toISOString().slice(0, 10);
    const prompt = [
      `Today is ${today}. Search ONLY official Indian government websites — especially bbmptax.karnataka.gov.in, bbmp.gov.in, and other verified karnataka.gov.in / *.gov.in / *.nic.in domains — for recent BBMP (Bengaluru) house / property tax announcements, portal updates, or official notices.`,
      'Return ONLY announcements directly grounded in official .gov.in or .nic.in search results. NEVER invent rates, deadlines, rebates, penalties, or rules. If none can be verified, return {"announcements":[]}.',
      'Provide short plain-language titles and summaries in English (en), Hindi (hi), and Kannada (kn).',
      'Return ONLY JSON matching: {"announcements":[{"title":{"en":"...","hi":"...","kn":"..."},"summary":{"en":"...","hi":"...","kn":"..."},"sourceName":"...","sourceUrl":"https://...gov.in/...","publishedDate":"YYYY-MM-DD","category":"portal_update|tax_notice|rebate_scheme|civic_alert|general"}]}',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const citedUrls = new Set<string>();
    const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
    for (const out of steps) {
      const stepObj = out as { type?: string; result?: unknown[]; content?: unknown[] };
      if (stepObj.type === 'google_search_result' && Array.isArray(stepObj.result)) {
        for (const res of stepObj.result) {
          const r = res as { url?: string };
          if (typeof r?.url === 'string') {
            const norm = normalizeUrl(r.url);
            if (norm) citedUrls.add(norm);
          }
        }
      }
      const content = Array.isArray(stepObj.content) ? stepObj.content : [];
      for (const part of content) {
        const annotations = Array.isArray((part as { annotations?: unknown[] }).annotations)
          ? (part as { annotations: unknown[] }).annotations
          : [];
        for (const ann of annotations) {
          const a = ann as { type?: string; url?: string };
          if (a.type === 'url_citation' && typeof a.url === 'string') {
            const norm = normalizeUrl(a.url);
            if (norm) citedUrls.add(norm);
          }
        }
      }
    }

    const rawText = (interaction.output_text || '').trim();
    const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const jsonText = fenced ? fenced[1].trim() : rawText;
    let items: Record<string, unknown>[] = [];
    try {
      const parsed = JSON.parse(jsonText) as { announcements?: Record<string, unknown>[] };
      items = Array.isArray(parsed)
        ? (parsed as Record<string, unknown>[])
        : Array.isArray(parsed?.announcements)
          ? parsed.announcements
          : [];
    } catch {
      console.warn('Could not parse announcement JSON; retaining previously verified records.');
      return;
    }

    const db = admin.firestore();
    const existingSnap = await db.collection('announcements').select('dedupeKey').get();
    const existingKeys = new Set<string>(
      existingSnap.docs.map((d) => String(d.get('dedupeKey') || '')).filter(Boolean)
    );

    const nowMs = Date.now();
    const verifiedAtIso = new Date(nowMs).toISOString();
    const batch = db.batch();
    let written = 0;

    for (const item of items) {
      const sourceUrl = typeof item.sourceUrl === 'string' ? item.sourceUrl.trim() : '';
      const normUrl = normalizeUrl(sourceUrl);
      if (!isOfficialGovUrl(sourceUrl) || !normUrl) continue;

      const isGrounded = Array.from(citedUrls).some(
        (cited) => cited === normUrl || (new URL(cited).origin === new URL(normUrl).origin && cited.startsWith(normUrl))
      );
      if (!isGrounded) continue;

      const publishedDate = typeof item.publishedDate === 'string' ? item.publishedDate.trim() : '';
      if (!isRecentIsoDate(publishedDate, nowMs)) continue;

      const titleObj = item.title as Record<string, unknown> | undefined;
      const summaryObj = item.summary as Record<string, unknown> | undefined;
      const titleEn = typeof titleObj?.en === 'string' ? titleObj.en.trim().slice(0, 180) : '';
      const summaryEn = typeof summaryObj?.en === 'string' ? summaryObj.en.trim().slice(0, 420) : '';
      if (!titleEn || !summaryEn) continue;

      const dedupeKey = buildDedupeKey(sourceUrl, titleEn);
      if (existingKeys.has(dedupeKey)) continue;
      existingKeys.add(dedupeKey);

      const category =
        typeof item.category === 'string' && VALID_CATEGORIES.has(item.category)
          ? item.category
          : 'general';

      const docId = createId(dedupeKey);
      batch.set(db.collection('announcements').doc(docId), {
        title: {
          en: titleEn,
          hi: typeof titleObj?.hi === 'string' && titleObj.hi.trim() ? titleObj.hi.trim().slice(0, 180) : titleEn,
          kn: typeof titleObj?.kn === 'string' && titleObj.kn.trim() ? titleObj.kn.trim().slice(0, 180) : titleEn,
        },
        summary: {
          en: summaryEn,
          hi: typeof summaryObj?.hi === 'string' && summaryObj.hi.trim() ? summaryObj.hi.trim().slice(0, 420) : summaryEn,
          kn: typeof summaryObj?.kn === 'string' && summaryObj.kn.trim() ? summaryObj.kn.trim().slice(0, 420) : summaryEn,
        },
        sourceName:
          typeof item.sourceName === 'string' && item.sourceName.trim()
            ? item.sourceName.trim().slice(0, 120)
            : new URL(sourceUrl).hostname,
        sourceUrl,
        publishedDate,
        verifiedAtIso,
        verified: true,
        dedupeKey,
        category,
      });
      written += 1;
    }

    if (written > 0) {
      await batch.commit();
      console.log(`Published ${written} newly verified official announcement(s).`);
    } else {
      console.log('No new verifiable official announcements found; existing records retained.');
    }
  }
);
