import type {
  AfterSurveyRecord,
  BeforeSurveyRecord,
  FeedbackRecord,
  IssueReportRecord,
} from '../types/models';

const FORMULA_INJECTION_REGEX = /^[=+\-@\t\r]/;

export function escapeCsvCell(rawValue: unknown): string {
  const stringValue =
    rawValue === null || rawValue === undefined ? '' : String(rawValue);

  // Neutralize spreadsheet formula injection
  const safeValue = FORMULA_INJECTION_REGEX.test(stringValue)
    ? `'${stringValue}`
    : stringValue;

  // RFC 4180 escaping
  const escaped = safeValue.replaceAll('"', '""');
  return `"${escaped}"`;
}

export function buildCsvContent(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(',');
  const dataLines = rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(','));
  // Prepend UTF-8 BOM so Hindi and Kannada Unicode render cleanly in Microsoft Excel
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
}

function formatDateIsoForCsv(record: {
  submittedAt: { toDate: () => Date } | null;
  clientSubmittedAt: string;
}): string {
  try {
    if (record.submittedAt && typeof record.submittedAt.toDate === 'function') {
      return record.submittedAt.toDate().toISOString();
    }
    return record.clientSubmittedAt || '';
  } catch {
    return record.clientSubmittedAt || '';
  }
}

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildBeforeSurveysCsv(records: BeforeSurveyRecord[]): string {
  const headers = [
    'Document ID',
    'Survey Type',
    'Submitted At (ISO)',
    'Language',
    'Ward / Area',
    'Awareness Score (0-100)',
    'Knows House Tax',
    'Knows Official Portal',
    'Paid Online Before',
    'Confidence Level (1-5)',
    'Knows Required Documents',
    'Primary Challenge',
    'App Version',
  ];
  const rows = records.map((r) => [
    r.id,
    r.surveyType,
    formatDateIsoForCsv(r),
    r.language,
    r.wardOrArea,
    r.awarenessScore,
    r.answers?.knowsHouseTax ?? '',
    r.answers?.knowsOfficialPortal ?? '',
    r.answers?.paidOnlineBefore ?? '',
    r.answers?.confidenceLevel ?? '',
    r.answers?.knowsRequiredDocuments ?? '',
    r.answers?.primaryChallenge ?? '',
    r.appVersion,
  ]);
  return buildCsvContent(headers, rows);
}

export function buildAfterSurveysCsv(records: AfterSurveyRecord[]): string {
  const headers = [
    'Document ID',
    'Survey Type',
    'Submitted At (ISO)',
    'Language',
    'Ward / Area',
    'Awareness Score (0-100)',
    'Understands House Tax Now',
    'Knows Official Portal Now',
    'Will Use Official Portal',
    'Confidence Level After (1-5)',
    'Knows Required Documents Now',
    'Most Helpful Feature',
    'App Version',
  ];
  const rows = records.map((r) => [
    r.id,
    r.surveyType,
    formatDateIsoForCsv(r),
    r.language,
    r.wardOrArea,
    r.awarenessScore,
    r.answers?.understandsHouseTaxNow ?? '',
    r.answers?.knowsOfficialPortalNow ?? '',
    r.answers?.willUseOfficialPortal ?? '',
    r.answers?.confidenceLevelAfter ?? '',
    r.answers?.knowsRequiredDocumentsNow ?? '',
    r.answers?.mostHelpfulFeature ?? '',
    r.appVersion,
  ]);
  return buildCsvContent(headers, rows);
}

export function buildFeedbackCsv(records: FeedbackRecord[]): string {
  const headers = [
    'Document ID',
    'Submitted At (ISO)',
    'Language',
    'Name',
    'Ward / Area',
    'Overall Rating (1-5)',
    'Ease of Understanding',
    'Language Clarity Rating (1-5)',
    'Suggestions',
    'App Version',
  ];
  const rows = records.map((r) => [
    r.id,
    formatDateIsoForCsv(r),
    r.language,
    r.name,
    r.wardOrArea,
    r.overallRating,
    r.easeOfUnderstanding,
    r.languageClarityRating,
    r.suggestions,
    r.appVersion,
  ]);
  return buildCsvContent(headers, rows);
}

export function exportBeforeSurveysCsv(records: BeforeSurveyRecord[]): void {
  triggerCsvDownload(
    `tax-sahay-before-surveys-${todayStamp()}.csv`,
    buildBeforeSurveysCsv(records)
  );
}

export function exportAfterSurveysCsv(records: AfterSurveyRecord[]): void {
  triggerCsvDownload(
    `tax-sahay-after-surveys-${todayStamp()}.csv`,
    buildAfterSurveysCsv(records)
  );
}

export function buildIssueReportsCsv(records: IssueReportRecord[]): string {
  const headers = [
    'Document ID',
    'Submitted At (ISO)',
    'Language',
    'Page / Section',
    'Issue Type',
    'Description',
    'Reference URL',
    'Status',
    'App Version',
  ];
  const rows = records.map((r) => [
    r.id,
    formatDateIsoForCsv(r),
    r.language,
    r.pageOrSection,
    r.issueType,
    r.description,
    r.referenceUrl,
    r.status,
    r.appVersion,
  ]);
  return buildCsvContent(headers, rows);
}

export function exportFeedbackCsv(records: FeedbackRecord[]): void {
  triggerCsvDownload(`tax-sahay-feedback-${todayStamp()}.csv`, buildFeedbackCsv(records));
}

export function exportIssueReportsCsv(records: IssueReportRecord[]): void {
  triggerCsvDownload(
    `tax-sahay-issue-reports-${todayStamp()}.csv`,
    buildIssueReportsCsv(records)
  );
}
