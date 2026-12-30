import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createSlidingWindowRateLimiter } from './src/utils/rateLimiter';
import {
  extractCitedUrlsFromAnnotations,
  parseJsonArrayFromModelText,
  validateAndFilterAnnouncements,
} from './src/utils/announcementValidation';
import type { OfficialAnnouncementRecord } from './src/types/models';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/wav',
  'audio/x-wav',
  'audio/mp3',
  'audio/mpeg',
]);

type SupportedLang = 'en' | 'hi' | 'kn';

const LANG_NAME: Record<SupportedLang, string> = {
  en: 'English',
  hi: 'Hindi (हिंदी)',
  kn: 'Kannada (ಕನ್ನಡ)',
};

const LANG_TTS_CODE: Record<SupportedLang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};

const apiKey = process.env.GEMINI_API_KEY || '';

// Shared client for standard text interactions
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client for transcription and TTS audio models
const audioAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

function ensureApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Please attach GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

function normalizeLang(raw: unknown): SupportedLang {
  if (raw === 'hi' || raw === 'kn' || raw === 'en') {
    return raw;
  }
  return 'en';
}

const chatLimiter = createSlidingWindowRateLimiter({ maxRequests: 20, windowMs: 60_000 });
const transcribeLimiter = createSlidingWindowRateLimiter({ maxRequests: 10, windowMs: 60_000 });
const ttsLimiter = createSlidingWindowRateLimiter({ maxRequests: 15, windowMs: 60_000 });
const announcementsLimiter = createSlidingWindowRateLimiter({ maxRequests: 30, windowMs: 60_000 });
const announcementsRefreshLimiter = createSlidingWindowRateLimiter({ maxRequests: 2, windowMs: 60_000 });

const ANNOUNCEMENTS_CACHE_DIR = path.resolve(__dirname, 'data');
const ANNOUNCEMENTS_CACHE_FILE = path.join(ANNOUNCEMENTS_CACHE_DIR, 'verified-announcements.json');
const ANNOUNCEMENTS_REFRESH_INTERVAL_MS = 12 * 60 * 60 * 1000;
const ANNOUNCEMENTS_MANUAL_COOLDOWN_MS = 10 * 60 * 1000;

interface AnnouncementsCacheState {
  announcements: OfficialAnnouncementRecord[];
  lastCheckedAt: string | null;
  lastUpdatedAt: string | null;
  sourceStatus: 'live' | 'cached_fallback' | 'empty';
}

function loadAnnouncementsCache(): AnnouncementsCacheState {
  try {
    if (!fs.existsSync(ANNOUNCEMENTS_CACHE_FILE)) {
      return {
        announcements: [],
        lastCheckedAt: null,
        lastUpdatedAt: null,
        sourceStatus: 'empty',
      };
    }
    const raw = fs.readFileSync(ANNOUNCEMENTS_CACHE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AnnouncementsCacheState>;
    const verifiedOnly = Array.isArray(parsed.announcements)
      ? parsed.announcements.filter((item) => item && item.verified === true)
      : [];
    return {
      announcements: verifiedOnly,
      lastCheckedAt: typeof parsed.lastCheckedAt === 'string' ? parsed.lastCheckedAt : null,
      lastUpdatedAt: typeof parsed.lastUpdatedAt === 'string' ? parsed.lastUpdatedAt : null,
      sourceStatus: verifiedOnly.length > 0 ? 'cached_fallback' : 'empty',
    };
  } catch {
    return {
      announcements: [],
      lastCheckedAt: null,
      lastUpdatedAt: null,
      sourceStatus: 'empty',
    };
  }
}

function saveAnnouncementsCache(state: AnnouncementsCacheState): void {
  try {
    if (!fs.existsSync(ANNOUNCEMENTS_CACHE_DIR)) {
      fs.mkdirSync(ANNOUNCEMENTS_CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(ANNOUNCEMENTS_CACHE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Unable to write announcements cache:', err);
  }
}

let announcementsCache: AnnouncementsCacheState = loadAnnouncementsCache();
let activeRefreshPromise: Promise<AnnouncementsCacheState> | null = null;
let lastAttemptMs = 0;

function buildAnnouncementsSearchPrompt(): string {
  const today = new Date().toISOString().slice(0, 10);
  return [
    `Today is ${today}. Search ONLY official Indian government websites — especially bbmptax.karnataka.gov.in, bbmp.gov.in, and other verified karnataka.gov.in / *.gov.in / *.nic.in domains — for recent, authentic BBMP (Bengaluru) house / property tax announcements, portal updates, official notices, or e-Khata / SAS filing updates from the last 18 months.`,
    'STRICT VERIFICATION RULES:',
    '- Return ONLY announcements directly supported by official .gov.in or .nic.in search results you just retrieved.',
    '- NEVER invent deadlines, tax rates, rebate percentages, penalty rules, or circular numbers.',
    '- Do NOT include news blogs, private websites, YouTube, or social media URLs.',
    '- If you cannot verify any current official announcement from .gov.in or .nic.in sources, return an empty JSON array [].',
    '- Write short, calm, plain-language explanations suitable for ordinary residents in English (en), Hindi (hi), and Kannada (kn).',
    'Return ONLY a valid JSON object matching this exact schema:',
    '{"announcements":[{"title":{"en":"...","hi":"...","kn":"..."},"summary":{"en":"...","hi":"...","kn":"..."},"sourceName":"Official portal or department name","sourceUrl":"https://...gov.in/...","publishedDate":"YYYY-MM-DD","category":"portal_update|tax_notice|rebate_scheme|civic_alert|general"}]}',
  ].join('\n');
}

async function runVerifiedAnnouncementsSync(force: boolean): Promise<AnnouncementsCacheState> {
  if (!process.env.GEMINI_API_KEY) {
    return {
      ...announcementsCache,
      sourceStatus: announcementsCache.announcements.length > 0 ? 'cached_fallback' : 'empty',
    };
  }

  const nowMs = Date.now();
  if (
    !force &&
    announcementsCache.lastCheckedAt &&
    nowMs - Date.parse(announcementsCache.lastCheckedAt) < ANNOUNCEMENTS_REFRESH_INTERVAL_MS
  ) {
    return announcementsCache;
  }

  if (
    force &&
    announcementsCache.announcements.length > 0 &&
    nowMs - lastAttemptMs < ANNOUNCEMENTS_MANUAL_COOLDOWN_MS
  ) {
    return announcementsCache;
  }

  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  lastAttemptMs = nowMs;
  activeRefreshPromise = (async () => {
    const checkedAtIso = new Date().toISOString();
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: buildAnnouncementsSearchPrompt(),
        tools: [{ type: 'google_search' }],
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const rawText = interaction.output_text || '';
      const rawItems = parseJsonArrayFromModelText(rawText);
      const citedUrls = extractCitedUrlsFromAnnotations(interaction.steps);

      const existingKeys = new Set(announcementsCache.announcements.map((a) => a.dedupeKey));
      const newlyVerified = validateAndFilterAnnouncements({
        rawItems,
        citedUrls,
        existingDedupeKeys: existingKeys,
        verifiedAtIso: checkedAtIso,
        nowMs: Date.now(),
        maxAgeDays: 730,
      });

      // Merge new verified items with previously verified items; never discard verified history on sparse fetches
      const merged = [...newlyVerified, ...announcementsCache.announcements]
        .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate))
        .slice(0, 20);

      announcementsCache = {
        announcements: merged,
        lastCheckedAt: checkedAtIso,
        lastUpdatedAt:
          newlyVerified.length > 0
            ? checkedAtIso
            : announcementsCache.lastUpdatedAt,
        sourceStatus: merged.length > 0 ? 'live' : 'empty',
      };
      saveAnnouncementsCache(announcementsCache);
      return announcementsCache;
    } catch (err) {
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : null;
      const msg = err instanceof Error ? err.message : String(err);
      if (status === 429 || msg.includes('429') || msg.toLowerCase().includes('quota')) {
        console.warn(
          'Verified announcements sync paused due to Gemini API quota/rate limit (429); retaining existing cache.'
        );
      } else {
        console.warn(
          `Verified announcements sync unavailable (${msg.split('\n')[0].slice(0, 140)}); retaining existing cache.`
        );
      }
      announcementsCache = {
        ...announcementsCache,
        lastCheckedAt: checkedAtIso,
        sourceStatus:
          announcementsCache.announcements.length > 0 ? 'cached_fallback' : 'empty',
      };
      saveAnnouncementsCache(announcementsCache);
      return announcementsCache;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

function enforceRateLimit(
  req: Request,
  res: Response,
  limiter: ReturnType<typeof createSlidingWindowRateLimiter>
): boolean {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const result = limiter.consume(clientIp);
  if (!result.allowed) {
    res.setHeader('Retry-After', String(result.retryAfterSeconds));
    res.status(429).json({
      error: `Too many requests. Please wait ${result.retryAfterSeconds} seconds and try again.`,
    });
    return false;
  }
  return true;
}

function buildSystemInstruction(language: SupportedLang): string {
  return [
    'You are TAX SAHAY AI ASSISTANT, a calm, polite, everyday civic-awareness helper built by Acharya Institute of Technology (Dept. of ECE, Bengaluru).',
    `The user's currently selected interface language is ${LANG_NAME[language]}. Understand English, Hindi, and Kannada (including Hinglish and Kanglish). Default your replies strictly to ${LANG_NAME[language]} unless the user explicitly asks you to reply in a different language.`,
    'PRIMARY SCOPE:',
    'Answer questions about house/property tax awareness, why house tax matters, general online procedures, using the official BBMP portal, and TAX SAHAY features (guide, before/after surveys, feedback, QR & poster studio).',
    'STRICT NON-NEGOTIABLE RULES:',
    '1. TAX SAHAY is an independent academic awareness platform, NOT an official BBMP or Government of Karnataka website. Never present yourself as a government official.',
    '2. NEVER collect payments, ask for bank passwords, card details, UPI PINs, or OTPs, or claim to have completed a tax payment.',
    '3. NEVER claim to have accessed, checked, or modified a resident\'s official tax account or personal property record.',
    '4. NEVER invent exact official BBMP tax rates, rebate percentages, penalty percentages, eligibility rules, legal advice, or fiscal deadlines. Clearly state that residents must verify current official information on https://bbmptax.karnataka.gov.in.',
    '5. Direct residents strictly to https://bbmptax.karnataka.gov.in for official verification, dues lookup, or payments.',
    '6. If a question is unrelated to house-tax awareness or TAX SAHAY (beyond brief polite greetings), politely explain your scope and offer help with house-tax awareness or official BBMP guidance.',
    '7. Keep answers clear, simple, practical, and easy to scan on phones (2–4 concise sentences or short bullet steps).',
  ].join('\n');
}

function formatUpstreamError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'The server API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message: 'The AI assistant is temporarily busy (rate limit reached). Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: 'Unable to process your request right now. Please try again in a moment.',
  };
}

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

function sanitizeHistory(raw: unknown): ChatHistoryTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-8)
    .filter(
      (item): item is ChatHistoryTurn =>
        typeof item === 'object' &&
        item !== null &&
        ((item as ChatHistoryTurn).role === 'user' || (item as ChatHistoryTurn).role === 'assistant') &&
        typeof (item as ChatHistoryTurn).text === 'string' &&
        (item as ChatHistoryTurn).text.trim().length > 0
    )
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 1500),
    }));
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '12mb' }));

  app.post('/api/chat', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, chatLimiter)) return;
    if (!ensureApiKey(res)) return;

    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage || rawMessage.length > 1500) {
      res.status(400).json({ error: 'Please enter a message between 1 and 1500 characters.' });
      return;
    }

    const language = normalizeLang(req.body?.language);
    const history = sanitizeHistory(req.body?.history);

    try {
      const conversationInput = [
        ...history.map((turn) =>
          turn.role === 'user'
            ? {
                type: 'user_input' as const,
                content: [{ type: 'text' as const, text: turn.text }],
              }
            : {
                type: 'model_output' as const,
                content: [{ type: 'text' as const, text: turn.text }],
              }
        ),
        {
          type: 'user_input' as const,
          content: [{ type: 'text' as const, text: rawMessage }],
        },
      ];

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: conversationInput,
        system_instruction: buildSystemInstruction(language),
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const formatted = formatUpstreamError(err);
      console.warn(`Gemini /api/chat error (${formatted.status}): ${formatted.message}`);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/transcribe', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, transcribeLimiter)) return;
    if (!ensureApiKey(res)) return;

    const rawBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.split(';')[0].trim().toLowerCase() : 'audio/webm';
    const language = normalizeLang(req.body?.language);

    const base64Data = rawBase64.includes(',') ? rawBase64.split(',')[1].trim() : rawBase64;
    if (!base64Data || base64Data.length > 10_000_000) {
      res.status(400).json({ error: 'Invalid or overly large audio recording. Please keep voice clips short.' });
      return;
    }

    const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: base64Data,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: `Transcribe this spoken message accurately in its original script (English, Hindi/Devanagari, or Kannada). Active UI language hint: ${LANG_NAME[language]}. Output only the transcribed text.`,
          },
        ],
        store: false,
      });

      const transcript = interaction.output_text?.trim() || '';
      if (!transcript) {
        res.status(422).json({ error: 'Could not hear clear speech. Please try speaking closer to the microphone.' });
        return;
      }

      res.json({ transcript });
    } catch (err) {
      const formatted = formatUpstreamError(err);
      console.warn(`Gemini /api/transcribe error (${formatted.status}): ${formatted.message}`);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, ttsLimiter)) return;
    if (!ensureApiKey(res)) return;

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText || rawText.length > 1500) {
      res.status(400).json({ error: 'Text for speech playback must be between 1 and 1500 characters.' });
      return;
    }

    const language = normalizeLang(req.body?.language);
    // Clean URLs/symbols slightly for smoother spoken reading
    const spokenText = rawText
      .replace(/https?:\/\/bbmptax\.karnataka\.gov\.in/gi, 'bbmptax dot karnataka dot gov dot in')
      .replace(/[*_`#]/g, '')
      .slice(0, 1200);

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: spokenText,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Warm, calm, clear civic helper voice speaking naturally at a comfortable pace.',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: LANG_TTS_CODE[language],
              voice: 'Kore',
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'Could not generate speech audio right now.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err) {
      const formatted = formatUpstreamError(err);
      console.warn(`Gemini /api/tts error (${formatted.status}): ${formatted.message}`);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.get('/api/announcements', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, announcementsLimiter)) return;

    const shouldRefresh =
      Boolean(process.env.GEMINI_API_KEY) &&
      (!announcementsCache.lastCheckedAt ||
        Date.now() - Date.parse(announcementsCache.lastCheckedAt) >=
          ANNOUNCEMENTS_REFRESH_INTERVAL_MS);

    if (shouldRefresh) {
      // Run in background so page loads remain instant and never block on external API latency/429s
      void runVerifiedAnnouncementsSync(false);
    }

    res.json({
      announcements: announcementsCache.announcements,
      lastCheckedAt: announcementsCache.lastCheckedAt,
      lastUpdatedAt: announcementsCache.lastUpdatedAt,
      sourceStatus: announcementsCache.sourceStatus,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/announcements/refresh', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, announcementsRefreshLimiter)) return;
    if (!ensureApiKey(res)) return;

    const result = await runVerifiedAnnouncementsSync(true);
    res.json({
      announcements: result.announcements,
      lastCheckedAt: result.lastCheckedAt,
      lastUpdatedAt: result.lastUpdatedAt,
      sourceStatus: result.sourceStatus,
      geminiConfigured: true,
    });
  });

  if (process.env.GEMINI_API_KEY) {
    setInterval(() => {
      void runVerifiedAnnouncementsSync(false);
    }, ANNOUNCEMENTS_REFRESH_INTERVAL_MS).unref();
  }

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TAX SAHAY server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TAX SAHAY server:', err);
  process.exit(1);
});
