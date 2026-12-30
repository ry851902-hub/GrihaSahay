import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAfterAwarenessScore,
  computeBeforeAwarenessScore,
} from '../config/surveyConfig';
import { computeAdminAnalytics } from './analyticsService';
import {
  buildAfterSurveysCsv,
  buildBeforeSurveysCsv,
  buildFeedbackCsv,
  escapeCsvCell,
} from './csvExportService';
import { isLocalOrPreviewHost, validateQrUrl } from '../utils/urlValidation';
import { en } from '../translations/en';
import { hi } from '../translations/hi';
import { kn } from '../translations/kn';
import type {
  AfterSurveyRecord,
  BeforeSurveyRecord,
  FeedbackRecord,
} from '../types/models';

test('awareness score math is identical across before and after surveys', () => {
  const beforeLow = computeBeforeAwarenessScore({
    knowsHouseTax: 'no',
    knowsOfficialPortal: 'no',
    paidOnlineBefore: 'no',
    confidenceLevel: 1,
    knowsRequiredDocuments: 'no',
    primaryChallenge: 'lack_of_awareness',
  });
  const afterLow = computeAfterAwarenessScore({
    understandsHouseTaxNow: 'no',
    knowsOfficialPortalNow: 'no',
    willUseOfficialPortal: 'no',
    confidenceLevelAfter: 1,
    knowsRequiredDocumentsNow: 'no',
    mostHelpfulFeature: 'tax_guide',
  });
  assert.equal(beforeLow, 0);
  assert.equal(afterLow, 0);

  const beforeHigh = computeBeforeAwarenessScore({
    knowsHouseTax: 'yes',
    knowsOfficialPortal: 'yes',
    paidOnlineBefore: 'yes',
    confidenceLevel: 5,
    knowsRequiredDocuments: 'yes',
    primaryChallenge: 'none',
  });
  const afterHigh = computeAfterAwarenessScore({
    understandsHouseTaxNow: 'yes',
    knowsOfficialPortalNow: 'yes',
    willUseOfficialPortal: 'yes',
    confidenceLevelAfter: 5,
    knowsRequiredDocumentsNow: 'yes',
    mostHelpfulFeature: 'local_language',
  });
  assert.equal(beforeHigh, 100);
  assert.equal(afterHigh, 100);
});

test('analytics returns null (never NaN) when collections are empty', () => {
  const summary = computeAdminAnalytics([], [], []);
  assert.equal(summary.beforeCount, 0);
  assert.equal(summary.afterCount, 0);
  assert.equal(summary.feedbackCount, 0);
  assert.equal(summary.avgBeforeAwareness, null);
  assert.equal(summary.avgAfterAwareness, null);
  assert.equal(summary.awarenessGainDelta, null);
  assert.equal(summary.portalAwarenessBeforePct, null);
  assert.equal(summary.portalAwarenessAfterPct, null);
  assert.equal(summary.avgFeedbackRating, null);
  assert.equal(summary.avgLanguageClarityRating, null);
});

test('analytics computes valid gain, portal percentages, and language counts', () => {
  const before: BeforeSurveyRecord[] = [
    {
      id: 'b1',
      surveyType: 'before',
      language: 'en',
      submittedAt: null,
      clientSubmittedAt: '2026-12-01T10:00:00.000Z',
      wardOrArea: 'Yelahanka',
      answers: {
        knowsHouseTax: 'somewhat',
        knowsOfficialPortal: 'no',
        paidOnlineBefore: 'no',
        confidenceLevel: 2,
        knowsRequiredDocuments: 'no',
        primaryChallenge: 'language_barrier',
      },
      awarenessScore: 18,
      appVersion: '1.0.0',
    },
    {
      id: 'b2',
      surveyType: 'before',
      language: 'kn',
      submittedAt: null,
      clientSubmittedAt: '2026-12-01T11:00:00.000Z',
      wardOrArea: 'Peenya',
      answers: {
        knowsHouseTax: 'yes',
        knowsOfficialPortal: 'yes',
        paidOnlineBefore: 'yes',
        confidenceLevel: 4,
        knowsRequiredDocuments: 'somewhat',
        primaryChallenge: 'portal_complexity',
      },
      awarenessScore: 81,
      appVersion: '1.0.0',
    },
  ];
  const after: AfterSurveyRecord[] = [
    {
      id: 'a1',
      surveyType: 'after',
      language: 'hi',
      submittedAt: null,
      clientSubmittedAt: '2026-12-02T10:00:00.000Z',
      wardOrArea: 'Yelahanka',
      answers: {
        understandsHouseTaxNow: 'yes',
        knowsOfficialPortalNow: 'yes',
        willUseOfficialPortal: 'yes',
        confidenceLevelAfter: 5,
        knowsRequiredDocumentsNow: 'yes',
        mostHelpfulFeature: 'local_language',
      },
      awarenessScore: 100,
      appVersion: '1.0.0',
    },
  ];
  const feedback: FeedbackRecord[] = [
    {
      id: 'f1',
      language: 'kn',
      submittedAt: null,
      clientSubmittedAt: '2026-12-02T10:05:00.000Z',
      name: 'Ramesh',
      wardOrArea: 'Peenya',
      overallRating: 5,
      easeOfUnderstanding: 'very_easy',
      languageClarityRating: 4,
      suggestions: 'ಬಹಳ ಉಪಯುಕ್ತವಾಗಿದೆ',
      appVersion: '1.0.0',
    },
  ];

  const summary = computeAdminAnalytics(before, after, feedback);
  assert.equal(summary.beforeCount, 2);
  assert.equal(summary.afterCount, 1);
  assert.equal(summary.feedbackCount, 1);
  assert.equal(summary.avgBeforeAwareness, 49.5);
  assert.equal(summary.avgAfterAwareness, 100);
  assert.equal(summary.awarenessGainDelta, 50.5);
  assert.equal(summary.portalAwarenessBeforePct, 50);
  assert.equal(summary.portalAwarenessAfterPct, 100);
  assert.equal(summary.avgFeedbackRating, 5);
  assert.equal(summary.avgLanguageClarityRating, 4);
  assert.deepEqual(
    summary.languageBreakdown.map((l) => l.count),
    [1, 1, 2]
  );
});

test('CSV export includes UTF-8 BOM, escapes quotes/commas/newlines, and blocks formula injection', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('+1+1'), `"'+1+1"`);
  assert.equal(escapeCsvCell('-100'), `"'-100"`);
  assert.equal(escapeCsvCell('@SUM(A1)'), `"'@SUM(A1)"`);
  assert.equal(escapeCsvCell('hello, "world"\nline2'), `"hello, ""world""\nline2"`);

  const feedbackCsv = buildFeedbackCsv([
    {
      id: 'f1',
      language: 'hi',
      submittedAt: null,
      clientSubmittedAt: '2026-12-02T10:05:00.000Z',
      name: '=evil',
      wardOrArea: 'मल्लेश्वरम',
      overallRating: 5,
      easeOfUnderstanding: 'very_easy',
      languageClarityRating: 5,
      suggestions: 'बहुत सरल और स्पष्ट, ಕನ್ನಡ भी अच्छा है',
      appVersion: '1.0.0',
    },
  ]);

  assert.ok(feedbackCsv.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM');
  assert.ok(feedbackCsv.includes(`"'=evil"`), 'Formula prefix must be neutralized');
  assert.ok(feedbackCsv.includes('मल्लेश्वरम'), 'Hindi text must be preserved');
  assert.ok(feedbackCsv.includes('ಕನ್ನಡ'), 'Kannada text must be preserved');

  const beforeCsv = buildBeforeSurveysCsv([]);
  const afterCsv = buildAfterSurveysCsv([]);
  assert.ok(beforeCsv.startsWith('\uFEFF'));
  assert.ok(afterCsv.startsWith('\uFEFF'));
});

test('QR URL validation rejects unsafe schemes and detects local/preview hosts', () => {
  assert.equal(validateQrUrl('https://taxsahay.example.org').valid, true);
  assert.equal(validateQrUrl('http://localhost:3000').valid, true);
  assert.equal(validateQrUrl('javascript:alert(1)').valid, false);
  assert.equal(validateQrUrl('not-a-url').valid, false);
  assert.equal(validateQrUrl('').valid, false);

  assert.equal(isLocalOrPreviewHost('http://localhost:3000'), true);
  assert.equal(isLocalOrPreviewHost('http://127.0.0.1:5173'), true);
  assert.equal(isLocalOrPreviewHost('https://ais-dev-abc.asia-east1.run.app'), true);
  assert.equal(isLocalOrPreviewHost('https://taxsahay.example.org'), false);
});

function collectKeys(obj: unknown, prefix = ''): string[] {
  if (typeof obj !== 'object' || obj === null) return [];
  if (Array.isArray(obj)) {
    return [`${prefix}[]=${obj.length}`];
  }
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'object' && v !== null) {
      keys.push(...collectKeys(v, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

test('EN, HI, and KN translations have 100% structural key parity', () => {
  const enKeys = collectKeys(en);
  const hiKeys = collectKeys(hi);
  const knKeys = collectKeys(kn);
  assert.deepEqual(hiKeys, enKeys, 'Hindi keys must match English keys identically');
  assert.deepEqual(knKeys, enKeys, 'Kannada keys must match English keys identically');
});
