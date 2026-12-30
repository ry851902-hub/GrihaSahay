import test from 'node:test';
import assert from 'node:assert/strict';
import { en } from '../translations/en';
import { kn } from '../translations/kn';
import type { OfficialAnnouncementRecord } from '../types/models';
import { searchSiteContent } from './siteSearch';

const sampleAnnouncements: OfficialAnnouncementRecord[] = [
  {
    id: 'ann_1',
    title: {
      en: 'BBMP Property Tax Self-Assessment Update',
      hi: 'बीबीएमपी संपत्ति कर अद्यतन',
      kn: 'ಬಿಬಿಎಂಪಿ ಆಸ್ತಿ ತೆರಿಗೆ ನವೀಕರಣ',
    },
    summary: {
      en: 'Check official notices on the BBMP portal.',
      hi: 'बीबीएमपी पोर्टल पर आधिकारिक सूचना देखें।',
      kn: 'ಬಿಬಿಎಂಪಿ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅಧಿಕೃತ ಸೂಚನೆ ಪರಿಶೀಲಿಸಿ.',
    },
    sourceName: 'BBMP Tax Portal',
    sourceUrl: 'https://bbmptax.karnataka.gov.in',
    publishedDate: '2026-04-01',
    verifiedAtIso: '2026-12-29T10:00:00Z',
    verified: true,
    dedupeKey: 'https://bbmptax.karnataka.gov.in::bbmp property tax self assessment update',
    category: 'portal_update',
  },
  {
    id: 'ann_unverified',
    title: { en: 'Hidden Unverified Item', hi: 'Hidden', kn: 'Hidden' },
    summary: { en: 'Should never appear.', hi: 'Should never appear.', kn: 'Should never appear.' },
    sourceName: 'Unknown',
    sourceUrl: 'https://example.com',
    publishedDate: '2026-04-01',
    verifiedAtIso: '2026-12-29T10:00:00Z',
    verified: false,
    dedupeKey: 'hidden',
    category: 'general',
  },
];

test('searchSiteContent finds guides, FAQs, and verified announcements only', () => {
  const results = searchSiteContent('self-assessment', 'en', en, sampleAnnouncements);
  assert.ok(results.some((r) => r.type === 'announcement' && r.id === 'ann-ann_1'));

  const hidden = searchSiteContent('Hidden Unverified', 'en', en, sampleAnnouncements);
  assert.equal(hidden.length, 0);

  const faqResults = searchSiteContent('receipt', 'en', en, sampleAnnouncements);
  assert.ok(faqResults.length > 0);
});

test('searchSiteContent works in Kannada without falling back to empty', () => {
  const results = searchSiteContent('ಬಿಬಿಎಂಪಿ', 'kn', kn, sampleAnnouncements);
  assert.ok(results.length > 0);
  assert.ok(results.some((r) => r.type === 'announcement'));
});

test('searchSiteContent returns curated starting points for empty query', () => {
  const defaults = searchSiteContent('', 'en', en, sampleAnnouncements);
  assert.ok(defaults.length > 0);
  assert.ok(defaults.every((r) => r.type === 'page' || r.type === 'announcement'));
});
