import type { TranslationSchema } from '../translations/types';
import type { OfficialAnnouncementRecord, SupportedLanguage } from '../types/models';

export type SearchResultType = 'guide' | 'faq' | 'myth' | 'announcement' | 'page';

export interface SiteSearchResult {
  id: string;
  type: SearchResultType;
  title: string;
  snippet: string;
  to: string;
  externalUrl?: string;
  score: number;
}

function buildSearchCorpus(
  language: SupportedLanguage,
  t: TranslationSchema,
  announcements: readonly OfficialAnnouncementRecord[]
): Omit<SiteSearchResult, 'score'>[] {
  const items: Omit<SiteSearchResult, 'score'>[] = [];

  // Key pages
  items.push(
    {
      id: 'page-home',
      type: 'page',
      title: `${t.meta.brandName} — ${t.nav.home}`,
      snippet: t.home.heroSubtitle,
      to: '/',
    },
    {
      id: 'page-guide',
      type: 'page',
      title: t.guide.pageTitle,
      snippet: t.guide.pageSubtitle,
      to: '/guide',
    },
    {
      id: 'page-announcements',
      type: 'page',
      title: t.announcements.pageTitle,
      snippet: t.announcements.pageSubtitle,
      to: '/announcements',
    },
    {
      id: 'page-before',
      type: 'page',
      title: t.beforeSurvey.pageTitle,
      snippet: t.beforeSurvey.pageSubtitle,
      to: '/survey/before',
    },
    {
      id: 'page-after',
      type: 'page',
      title: t.afterSurvey.pageTitle,
      snippet: t.afterSurvey.pageSubtitle,
      to: '/survey/after',
    },
    {
      id: 'page-feedback',
      type: 'page',
      title: t.feedback.pageTitle,
      snippet: t.feedback.pageSubtitle,
      to: '/feedback',
    },
    {
      id: 'page-poster',
      type: 'page',
      title: t.poster.pageTitle,
      snippet: t.poster.pageSubtitle,
      to: '/poster',
    },
    {
      id: 'page-privacy',
      type: 'page',
      title: t.privacy.pageTitle,
      snippet: t.privacy.pageSubtitle,
      to: '/privacy',
    },
    {
      id: 'page-report',
      type: 'page',
      title: t.report.pageTitle,
      snippet: t.report.pageSubtitle,
      to: '/report',
    }
  );

  // Guide modules & step-by-step guide
  items.push({
    id: 'guide-m1',
    type: 'guide',
    title: t.guide.module1Title,
    snippet: `${t.guide.module1Body} ${t.guide.module1Points.join(' ')}`,
    to: '/guide#guide-basics',
  });
  items.push({
    id: 'guide-m2',
    type: 'guide',
    title: t.guide.module2Title,
    snippet: `${t.guide.module2Body} ${t.guide.module2Checklist.join(' ')}`,
    to: '/guide#guide-basics',
  });
  t.guide.module3Steps.forEach((step, idx) => {
    items.push({
      id: `guide-step-${idx}`,
      type: 'guide',
      title: `${t.guide.module3Title} — ${step.title}`,
      snippet: step.detail,
      to: '/guide#guide-steps',
    });
  });
  items.push({
    id: 'guide-m4',
    type: 'guide',
    title: t.guide.module4Title,
    snippet: t.guide.module4Tips.join(' '),
    to: '/guide#guide-safety',
  });

  // FAQs
  t.guide.faqs.forEach((faq, idx) => {
    items.push({
      id: `faq-${idx}`,
      type: 'faq',
      title: faq.question,
      snippet: faq.answer,
      to: '/guide#guide-faq',
    });
  });

  // Myths vs Reality
  t.guide.myths.forEach((myth, idx) => {
    items.push({
      id: `myth-${idx}`,
      type: 'myth',
      title: myth.myth,
      snippet: myth.reality,
      to: '/guide#guide-myths',
    });
  });

  // Verified official announcements
  announcements.forEach((ann) => {
    if (!ann.verified) return;
    items.push({
      id: `ann-${ann.id}`,
      type: 'announcement',
      title: ann.title[language] || ann.title.en,
      snippet: ann.summary[language] || ann.summary.en,
      to: '/announcements',
      externalUrl: ann.sourceUrl,
    });
  });

  return items;
}

function scoreMatch(item: Omit<SiteSearchResult, 'score'>, queryTokens: string[], fullQuery: string): number {
  const titleLower = item.title.toLowerCase();
  const snippetLower = item.snippet.toLowerCase();
  let score = 0;

  if (titleLower.includes(fullQuery)) score += 12;
  if (snippetLower.includes(fullQuery)) score += 5;

  for (const token of queryTokens) {
    const inTitle = titleLower.includes(token);
    const inSnippet = snippetLower.includes(token);
    if (!inTitle && !inSnippet) {
      return 0;
    }
    if (inTitle) score += 6;
    if (inSnippet) score += 2;
  }

  if (item.type === 'announcement') score += 1;
  if (item.type === 'guide') score += 1;
  return score;
}

export function searchSiteContent(
  rawQuery: string,
  language: SupportedLanguage,
  t: TranslationSchema,
  announcements: readonly OfficialAnnouncementRecord[] = [],
  maxResults: number = 14
): SiteSearchResult[] {
  const trimmed = rawQuery.trim().toLowerCase();
  const corpus = buildSearchCorpus(language, t, announcements);

  if (!trimmed) {
    // Show helpful default starting points without noisy dumping
    return corpus
      .filter((item) => item.type === 'page' || item.type === 'announcement')
      .slice(0, 8)
      .map((item) => ({ ...item, score: 1 }));
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const scored: SiteSearchResult[] = [];

  for (const item of corpus) {
    const score = scoreMatch(item, tokens, trimmed);
    if (score > 0) {
      scored.push({
        ...item,
        snippet: item.snippet.length > 165 ? `${item.snippet.slice(0, 162)}…` : item.snippet,
        score,
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);
}
