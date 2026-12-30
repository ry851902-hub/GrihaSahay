import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnnouncementDedupeKey,
  extractCitedUrlsFromAnnotations,
  isOfficialGovUrl,
  isRecentEnoughDate,
  isValidIsoDate,
  parseJsonArrayFromModelText,
  validateAndFilterAnnouncements,
} from './announcementValidation';

test('isOfficialGovUrl only allows HTTPS .gov.in and .nic.in domains', () => {
  assert.equal(isOfficialGovUrl('https://bbmptax.karnataka.gov.in'), true);
  assert.equal(isOfficialGovUrl('https://bbmptax.karnataka.gov.in/'), true);
  assert.equal(isOfficialGovUrl('https://site.bbmp.gov.in/notices'), true);
  assert.equal(isOfficialGovUrl('https://www.karnataka.nic.in/tax'), true);

  assert.equal(isOfficialGovUrl('http://bbmptax.karnataka.gov.in'), false);
  assert.equal(isOfficialGovUrl('https://bbmptax.karnataka.gov.in.evil.com'), false);
  assert.equal(isOfficialGovUrl('https://fakebbmp.org/tax'), false);
  assert.equal(isOfficialGovUrl('https://user:pass@bbmp.gov.in'), false);
  assert.equal(isOfficialGovUrl('javascript:alert(1)'), false);
  assert.equal(isOfficialGovUrl(''), false);
});

test('isValidIsoDate and isRecentEnoughDate enforce real recent dates', () => {
  const nowMs = Date.parse('2026-12-29T12:00:00Z');
  assert.equal(isValidIsoDate('2026-04-01'), true);
  assert.equal(isValidIsoDate('2026-02-30'), false);
  assert.equal(isValidIsoDate('01-04-2026'), false);

  assert.equal(isRecentEnoughDate('2026-05-10', nowMs), true);
  assert.equal(isRecentEnoughDate('2020-01-01', nowMs), false);
  assert.equal(isRecentEnoughDate('2027-06-01', nowMs), false);
});

test('validateAndFilterAnnouncements rejects ungrounded, unofficial, outdated, and duplicate items', () => {
  const nowMs = Date.parse('2026-12-29T12:00:00Z');
  const citedUrls = [
    'https://bbmptax.karnataka.gov.in/',
    'https://bbmp.gov.in/home',
  ];

  const validItem = {
    title: { en: 'BBMP Property Tax Online Portal', hi: 'बीबीएमपी ऑनलाइन पोर्टल', kn: 'ಬಿಬಿಎಂಪಿ ಆನ್‌ಲೈನ್ ಪೋರ್ಟಲ್' },
    summary: { en: 'Official portal for online property tax.', hi: 'ऑनलाइन कर के लिए आधिकारिक पोर्टल।', kn: 'ಆನ್‌ಲೈನ್ ತೆರಿಗೆ ಅಧಿಕೃತ ಪೋರ್ಟಲ್.' },
    sourceName: 'BBMP Tax Portal',
    sourceUrl: 'https://bbmptax.karnataka.gov.in',
    publishedDate: '2026-04-15',
    category: 'portal_update',
  };

  const duplicateItem = { ...validItem };
  const ungroundedItem = {
    ...validItem,
    title: { en: 'Invented Tax Notice', hi: 'नकली नोटिस', kn: 'ನಕಲಿ ಸೂಚನೆ' },
    sourceUrl: 'https://fake.karnataka.gov.in/unverified',
  };
  const unofficialItem = {
    ...validItem,
    title: { en: 'Random Blog Post', hi: 'ब्लॉग', kn: 'ಬ್ಲಾಗ್' },
    sourceUrl: 'https://newsblog.example.com/bbmp',
  };
  const outdatedItem = {
    ...validItem,
    title: { en: 'Old 2021 Circular', hi: 'पुराना सर्कुलर', kn: 'ಹಳೆಯ ಸುತ್ತೋಲೆ' },
    publishedDate: '2021-03-10',
  };

  const result = validateAndFilterAnnouncements({
    rawItems: [validItem, duplicateItem, ungroundedItem, unofficialItem, outdatedItem],
    citedUrls,
    nowMs,
  });

  assert.equal(result.length, 1);
  assert.equal(result[0].title.en, 'BBMP Property Tax Online Portal');
  assert.equal(result[0].verified, true);
  assert.equal(
    result[0].dedupeKey,
    buildAnnouncementDedupeKey('https://bbmptax.karnataka.gov.in', 'BBMP Property Tax Online Portal')
  );
});

test('extractCitedUrlsFromAnnotations and parseJsonArrayFromModelText parse Interactions payload', () => {
  const urls = extractCitedUrlsFromAnnotations([
    {
      type: 'model_output',
      content: [
        {
          type: 'text',
          text: 'Verified notice',
          annotations: [
            { type: 'url_citation', url: 'https://bbmptax.karnataka.gov.in/' },
            { type: 'other', url: 'https://ignored.example.com' },
          ],
        },
      ],
    },
  ]);
  assert.deepEqual(urls, ['https://bbmptax.karnataka.gov.in/']);

  const parsed = parseJsonArrayFromModelText('```json\n{"announcements":[{"a":1}]}\n```');
  assert.deepEqual(parsed, [{ a: 1 }]);
});
