import type { Timestamp } from 'firebase/firestore';

export type SupportedLanguage = 'en' | 'hi' | 'kn';

export type YesSomewhatNo = 'yes' | 'somewhat' | 'no';
export type YesNo = 'yes' | 'no';
export type PaidOnlineBefore = 'yes' | 'no' | 'not_applicable';
export type WillUseOfficialPortal = 'yes' | 'maybe' | 'no';
export type RatingScale = 1 | 2 | 3 | 4 | 5;

export type PrimaryChallenge =
  | 'lack_of_awareness'
  | 'language_barrier'
  | 'portal_complexity'
  | 'trust_concerns'
  | 'none';

export type MostHelpfulFeature =
  | 'tax_guide'
  | 'local_language'
  | 'bbmp_redirect'
  | 'qr_poster';

export type EaseOfUnderstanding = 'very_easy' | 'easy' | 'neutral' | 'difficult';

export interface BeforeSurveyAnswers {
  knowsHouseTax: YesSomewhatNo;
  knowsOfficialPortal: YesNo;
  paidOnlineBefore: PaidOnlineBefore;
  confidenceLevel: RatingScale;
  knowsRequiredDocuments: YesSomewhatNo;
  primaryChallenge: PrimaryChallenge;
}

export interface BeforeSurveyDoc {
  surveyType: 'before';
  language: SupportedLanguage;
  submittedAt: Timestamp | null;
  clientSubmittedAt: string;
  wardOrArea: string;
  answers: BeforeSurveyAnswers;
  awarenessScore: number;
  appVersion: '1.0.0';
}

export interface BeforeSurveyRecord extends BeforeSurveyDoc {
  id: string;
}

export interface AfterSurveyAnswers {
  understandsHouseTaxNow: YesSomewhatNo;
  knowsOfficialPortalNow: YesNo;
  willUseOfficialPortal: WillUseOfficialPortal;
  confidenceLevelAfter: RatingScale;
  knowsRequiredDocumentsNow: YesSomewhatNo;
  mostHelpfulFeature: MostHelpfulFeature;
}

export interface AfterSurveyDoc {
  surveyType: 'after';
  language: SupportedLanguage;
  submittedAt: Timestamp | null;
  clientSubmittedAt: string;
  wardOrArea: string;
  answers: AfterSurveyAnswers;
  awarenessScore: number;
  appVersion: '1.0.0';
}

export interface AfterSurveyRecord extends AfterSurveyDoc {
  id: string;
}

export interface FeedbackDoc {
  language: SupportedLanguage;
  submittedAt: Timestamp | null;
  clientSubmittedAt: string;
  name: string;
  wardOrArea: string;
  overallRating: RatingScale;
  easeOfUnderstanding: EaseOfUnderstanding;
  languageClarityRating: RatingScale;
  suggestions: string;
  appVersion: '1.0.0';
}

export interface FeedbackRecord extends FeedbackDoc {
  id: string;
}

export interface LanguageBreakdownItem {
  code: SupportedLanguage;
  label: string;
  count: number;
}

export interface DistributionItem {
  key: string;
  label: string;
  count: number;
}

export interface AdminAnalyticsSummary {
  beforeCount: number;
  afterCount: number;
  feedbackCount: number;
  avgBeforeAwareness: number | null;
  avgAfterAwareness: number | null;
  awarenessGainDelta: number | null;
  avgBeforeConfidence: number | null;
  avgAfterConfidence: number | null;
  portalAwarenessBeforePct: number | null;
  portalAwarenessAfterPct: number | null;
  avgFeedbackRating: number | null;
  avgLanguageClarityRating: number | null;
  languageBreakdown: LanguageBreakdownItem[];
  ratingDistribution: DistributionItem[];
  challengesBreakdown: DistributionItem[];
  helpfulFeaturesBreakdown: DistributionItem[];
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface LocalizedText {
  en: string;
  hi: string;
  kn: string;
}

export type AnnouncementCategory =
  | 'portal_update'
  | 'tax_notice'
  | 'rebate_scheme'
  | 'civic_alert'
  | 'general';

export interface OfficialAnnouncementRecord {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  sourceName: string;
  sourceUrl: string;
  publishedDate: string;
  verifiedAtIso: string;
  verified: boolean;
  dedupeKey: string;
  category: AnnouncementCategory;
}

export type ReportPageSection =
  | 'guide'
  | 'announcements'
  | 'faq'
  | 'chatbot'
  | 'survey'
  | 'poster'
  | 'other';

export type ReportIssueType =
  | 'outdated_info'
  | 'incorrect_detail'
  | 'broken_link'
  | 'translation_error'
  | 'accessibility'
  | 'other';

export interface IssueReportDoc {
  language: SupportedLanguage;
  pageOrSection: ReportPageSection;
  issueType: ReportIssueType;
  description: string;
  referenceUrl: string;
  status: 'open';
  submittedAt: Timestamp | null;
  clientSubmittedAt: string;
  appVersion: '1.0.0';
}

export interface IssueReportRecord extends IssueReportDoc {
  id: string;
}
