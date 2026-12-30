import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore';
import {
  APP_VERSION,
  FIELD_LIMITS,
  MOST_HELPFUL_FEATURE_OPTIONS,
  PAID_ONLINE_OPTIONS,
  PRIMARY_CHALLENGE_OPTIONS,
  WILL_USE_PORTAL_OPTIONS,
  YES_NO_OPTIONS,
  YES_SOMEWHAT_NO_OPTIONS,
  EASE_OF_UNDERSTANDING_OPTIONS,
  REPORT_ISSUE_TYPE_OPTIONS,
  REPORT_PAGE_OPTIONS,
  computeAfterAwarenessScore,
  computeBeforeAwarenessScore,
} from '../config/surveyConfig';
import { auth, db, firebaseConfigError, isFirebaseConfigured } from '../firebase/firebase';
import {
  OperationType,
  type AfterSurveyAnswers,
  type AfterSurveyRecord,
  type BeforeSurveyAnswers,
  type BeforeSurveyRecord,
  type EaseOfUnderstanding,
  type FeedbackRecord,
  type FirestoreErrorInfo,
  type IssueReportRecord,
  type RatingScale,
  type ReportIssueType,
  type ReportPageSection,
  type SupportedLanguage,
} from '../types/models';

const COLLECTIONS = {
  before: 'before_surveys',
  after: 'after_surveys',
  feedback: 'feedback',
  reports: 'issue_reports',
} as const;

const ADMIN_FETCH_LIMIT = 500;

function isSupportedLanguage(val: unknown): val is SupportedLanguage {
  return val === 'en' || val === 'hi' || val === 'kn';
}

function isRatingScale(val: unknown): val is RatingScale {
  return typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= 5;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getFriendlyFirestoreErrorMessage(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return 'Submission could not be saved due to database security permissions. Please verify Firestore rules.';
  }
  if (lower.includes('quota')) {
    return 'Database daily quota has been reached. Please try again after quota resets.';
  }
  if (lower.includes('unavailable') || lower.includes('offline') || lower.includes('network')) {
    return 'Unable to reach the database right now. Please check your internet connection and try again.';
  }
  if (lower.includes('not configured')) {
    return 'Firebase is not configured yet. Please connect Firebase before submitting responses.';
  }
  return fallback;
}

export interface SubmitBeforeSurveyInput {
  language: SupportedLanguage;
  wardOrArea: string;
  answers: BeforeSurveyAnswers;
}

export interface SubmitAfterSurveyInput {
  language: SupportedLanguage;
  wardOrArea: string;
  answers: AfterSurveyAnswers;
}

export interface SubmitFeedbackInput {
  language: SupportedLanguage;
  name: string;
  wardOrArea: string;
  overallRating: RatingScale;
  easeOfUnderstanding: EaseOfUnderstanding;
  languageClarityRating: RatingScale;
  suggestions: string;
}

export interface SubmitIssueReportInput {
  language: SupportedLanguage;
  pageOrSection: ReportPageSection;
  issueType: ReportIssueType;
  description: string;
  referenceUrl: string;
}

function validateBeforeInput(input: SubmitBeforeSurveyInput): void {
  if (!isSupportedLanguage(input.language)) {
    throw new Error('Invalid language selected.');
  }
  const a = input.answers;
  if (!YES_SOMEWHAT_NO_OPTIONS.includes(a.knowsHouseTax)) {
    throw new Error('Invalid response for house tax awareness.');
  }
  if (!YES_NO_OPTIONS.includes(a.knowsOfficialPortal)) {
    throw new Error('Invalid response for official portal awareness.');
  }
  if (!PAID_ONLINE_OPTIONS.includes(a.paidOnlineBefore)) {
    throw new Error('Invalid response for previous online payment.');
  }
  if (!isRatingScale(a.confidenceLevel)) {
    throw new Error('Confidence level must be an integer between 1 and 5.');
  }
  if (!YES_SOMEWHAT_NO_OPTIONS.includes(a.knowsRequiredDocuments)) {
    throw new Error('Invalid response for document awareness.');
  }
  if (!PRIMARY_CHALLENGE_OPTIONS.includes(a.primaryChallenge)) {
    throw new Error('Invalid response for primary challenge.');
  }
}

function validateAfterInput(input: SubmitAfterSurveyInput): void {
  if (!isSupportedLanguage(input.language)) {
    throw new Error('Invalid language selected.');
  }
  const a = input.answers;
  if (!YES_SOMEWHAT_NO_OPTIONS.includes(a.understandsHouseTaxNow)) {
    throw new Error('Invalid response for current house tax understanding.');
  }
  if (!YES_NO_OPTIONS.includes(a.knowsOfficialPortalNow)) {
    throw new Error('Invalid response for official portal awareness.');
  }
  if (!WILL_USE_PORTAL_OPTIONS.includes(a.willUseOfficialPortal)) {
    throw new Error('Invalid response for future portal usage.');
  }
  if (!isRatingScale(a.confidenceLevelAfter)) {
    throw new Error('Confidence level must be an integer between 1 and 5.');
  }
  if (!YES_SOMEWHAT_NO_OPTIONS.includes(a.knowsRequiredDocumentsNow)) {
    throw new Error('Invalid response for required documents.');
  }
  if (!MOST_HELPFUL_FEATURE_OPTIONS.includes(a.mostHelpfulFeature)) {
    throw new Error('Invalid response for most helpful feature.');
  }
}

function validateFeedbackInput(input: SubmitFeedbackInput): void {
  if (!isSupportedLanguage(input.language)) {
    throw new Error('Invalid language selected.');
  }
  if (!isRatingScale(input.overallRating)) {
    throw new Error('Overall rating must be between 1 and 5.');
  }
  if (!EASE_OF_UNDERSTANDING_OPTIONS.includes(input.easeOfUnderstanding)) {
    throw new Error('Please choose ease of understanding.');
  }
  if (!isRatingScale(input.languageClarityRating)) {
    throw new Error('Language clarity rating must be between 1 and 5.');
  }
  const cleanSuggestions = input.suggestions.trim();
  if (
    cleanSuggestions.length < FIELD_LIMITS.suggestionsMin ||
    cleanSuggestions.length > FIELD_LIMITS.suggestionsMax
  ) {
    throw new Error(
      `Suggestions must be between ${FIELD_LIMITS.suggestionsMin} and ${FIELD_LIMITS.suggestionsMax} characters.`
    );
  }
}

function validateIssueReportInput(input: SubmitIssueReportInput): void {
  if (!isSupportedLanguage(input.language)) {
    throw new Error('Invalid language selected.');
  }
  if (!(REPORT_PAGE_OPTIONS as readonly string[]).includes(input.pageOrSection)) {
    throw new Error('Please choose a valid page or section.');
  }
  if (!(REPORT_ISSUE_TYPE_OPTIONS as readonly string[]).includes(input.issueType)) {
    throw new Error('Please choose a valid issue type.');
  }
  const cleanDescription = input.description.trim();
  if (
    cleanDescription.length < FIELD_LIMITS.reportDescriptionMin ||
    cleanDescription.length > FIELD_LIMITS.reportDescriptionMax
  ) {
    throw new Error(
      `Description must be between ${FIELD_LIMITS.reportDescriptionMin} and ${FIELD_LIMITS.reportDescriptionMax} characters.`
    );
  }
  const cleanRefUrl = input.referenceUrl.trim();
  if (cleanRefUrl.length > FIELD_LIMITS.referenceUrlMax) {
    throw new Error(`Reference URL must be ${FIELD_LIMITS.referenceUrlMax} characters or fewer.`);
  }
  if (cleanRefUrl) {
    try {
      const parsed = new URL(cleanRefUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('Reference URL must start with https:// or http://');
      }
    } catch {
      throw new Error('Please enter a valid reference URL starting with https:// or http://.');
    }
  }
}

export async function submitBeforeSurvey(input: SubmitBeforeSurveyInput): Promise<string> {
  if (!isFirebaseConfigured || !db) {
    throw new Error(firebaseConfigError || 'Firebase is not configured.');
  }
  validateBeforeInput(input);

  const wardOrArea = input.wardOrArea.trim().slice(0, FIELD_LIMITS.wardOrAreaMax);
  const clientSubmittedAt = new Date().toISOString().slice(0, FIELD_LIMITS.clientSubmittedAtMax);
  const awarenessScore = computeBeforeAwarenessScore(input.answers);

  try {
    const docRef = await addDoc(collection(db, COLLECTIONS.before), {
      surveyType: 'before',
      language: input.language,
      submittedAt: serverTimestamp(),
      clientSubmittedAt,
      wardOrArea,
      answers: {
        knowsHouseTax: input.answers.knowsHouseTax,
        knowsOfficialPortal: input.answers.knowsOfficialPortal,
        paidOnlineBefore: input.answers.paidOnlineBefore,
        confidenceLevel: input.answers.confidenceLevel,
        knowsRequiredDocuments: input.answers.knowsRequiredDocuments,
        primaryChallenge: input.answers.primaryChallenge,
      },
      awarenessScore,
      appVersion: APP_VERSION,
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COLLECTIONS.before);
  }
}

export async function submitAfterSurvey(input: SubmitAfterSurveyInput): Promise<string> {
  if (!isFirebaseConfigured || !db) {
    throw new Error(firebaseConfigError || 'Firebase is not configured.');
  }
  validateAfterInput(input);

  const wardOrArea = input.wardOrArea.trim().slice(0, FIELD_LIMITS.wardOrAreaMax);
  const clientSubmittedAt = new Date().toISOString().slice(0, FIELD_LIMITS.clientSubmittedAtMax);
  const awarenessScore = computeAfterAwarenessScore(input.answers);

  try {
    const docRef = await addDoc(collection(db, COLLECTIONS.after), {
      surveyType: 'after',
      language: input.language,
      submittedAt: serverTimestamp(),
      clientSubmittedAt,
      wardOrArea,
      answers: {
        understandsHouseTaxNow: input.answers.understandsHouseTaxNow,
        knowsOfficialPortalNow: input.answers.knowsOfficialPortalNow,
        willUseOfficialPortal: input.answers.willUseOfficialPortal,
        confidenceLevelAfter: input.answers.confidenceLevelAfter,
        knowsRequiredDocumentsNow: input.answers.knowsRequiredDocumentsNow,
        mostHelpfulFeature: input.answers.mostHelpfulFeature,
      },
      awarenessScore,
      appVersion: APP_VERSION,
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COLLECTIONS.after);
  }
}

export async function submitFeedback(input: SubmitFeedbackInput): Promise<string> {
  if (!isFirebaseConfigured || !db) {
    throw new Error(firebaseConfigError || 'Firebase is not configured.');
  }
  validateFeedbackInput(input);

  const name = input.name.trim().slice(0, FIELD_LIMITS.nameMax);
  const wardOrArea = input.wardOrArea.trim().slice(0, FIELD_LIMITS.wardOrAreaMax);
  const suggestions = input.suggestions.trim().slice(0, FIELD_LIMITS.suggestionsMax);
  const clientSubmittedAt = new Date().toISOString().slice(0, FIELD_LIMITS.clientSubmittedAtMax);

  try {
    const docRef = await addDoc(collection(db, COLLECTIONS.feedback), {
      language: input.language,
      submittedAt: serverTimestamp(),
      clientSubmittedAt,
      name,
      wardOrArea,
      overallRating: input.overallRating,
      easeOfUnderstanding: input.easeOfUnderstanding,
      languageClarityRating: input.languageClarityRating,
      suggestions,
      appVersion: APP_VERSION,
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COLLECTIONS.feedback);
  }
}

export async function submitIssueReport(input: SubmitIssueReportInput): Promise<string> {
  if (!isFirebaseConfigured || !db) {
    throw new Error(firebaseConfigError || 'Firebase is not configured.');
  }
  validateIssueReportInput(input);

  const description = input.description.trim().slice(0, FIELD_LIMITS.reportDescriptionMax);
  const referenceUrl = input.referenceUrl.trim().slice(0, FIELD_LIMITS.referenceUrlMax);
  const clientSubmittedAt = new Date().toISOString().slice(0, FIELD_LIMITS.clientSubmittedAtMax);

  try {
    const docRef = await addDoc(collection(db, COLLECTIONS.reports), {
      language: input.language,
      pageOrSection: input.pageOrSection,
      issueType: input.issueType,
      description,
      referenceUrl,
      status: 'open',
      submittedAt: serverTimestamp(),
      clientSubmittedAt,
      appVersion: APP_VERSION,
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COLLECTIONS.reports);
  }
}

function mapTimestamp(value: unknown): Timestamp | null {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as Timestamp).toDate === 'function'
  ) {
    return value as Timestamp;
  }
  return null;
}

function mapBeforeDoc(snap: QueryDocumentSnapshot<DocumentData>): BeforeSurveyRecord {
  const data = snap.data();
  return {
    id: snap.id,
    surveyType: 'before',
    language: isSupportedLanguage(data.language) ? data.language : 'en',
    submittedAt: mapTimestamp(data.submittedAt),
    clientSubmittedAt: typeof data.clientSubmittedAt === 'string' ? data.clientSubmittedAt : '',
    wardOrArea: typeof data.wardOrArea === 'string' ? data.wardOrArea : '',
    answers: data.answers as BeforeSurveyAnswers,
    awarenessScore: typeof data.awarenessScore === 'number' ? data.awarenessScore : 0,
    appVersion: '1.0.0',
  };
}

function mapAfterDoc(snap: QueryDocumentSnapshot<DocumentData>): AfterSurveyRecord {
  const data = snap.data();
  return {
    id: snap.id,
    surveyType: 'after',
    language: isSupportedLanguage(data.language) ? data.language : 'en',
    submittedAt: mapTimestamp(data.submittedAt),
    clientSubmittedAt: typeof data.clientSubmittedAt === 'string' ? data.clientSubmittedAt : '',
    wardOrArea: typeof data.wardOrArea === 'string' ? data.wardOrArea : '',
    answers: data.answers as AfterSurveyAnswers,
    awarenessScore: typeof data.awarenessScore === 'number' ? data.awarenessScore : 0,
    appVersion: '1.0.0',
  };
}

function mapFeedbackDoc(snap: QueryDocumentSnapshot<DocumentData>): FeedbackRecord {
  const data = snap.data();
  return {
    id: snap.id,
    language: isSupportedLanguage(data.language) ? data.language : 'en',
    submittedAt: mapTimestamp(data.submittedAt),
    clientSubmittedAt: typeof data.clientSubmittedAt === 'string' ? data.clientSubmittedAt : '',
    name: typeof data.name === 'string' ? data.name : '',
    wardOrArea: typeof data.wardOrArea === 'string' ? data.wardOrArea : '',
    overallRating: isRatingScale(data.overallRating) ? data.overallRating : 3,
    easeOfUnderstanding: EASE_OF_UNDERSTANDING_OPTIONS.includes(data.easeOfUnderstanding)
      ? (data.easeOfUnderstanding as EaseOfUnderstanding)
      : 'neutral',
    languageClarityRating: isRatingScale(data.languageClarityRating)
      ? data.languageClarityRating
      : 3,
    suggestions: typeof data.suggestions === 'string' ? data.suggestions : '',
    appVersion: '1.0.0',
  };
}

export async function fetchBeforeSurveys(): Promise<BeforeSurveyRecord[]> {
  if (!isFirebaseConfigured || !db) {
    throw new Error(firebaseConfigError || 'Firebase is not configured.');
  }
  if (!auth?.currentUser) {
    throw new Error('Administrator authentication is required.');
  }
  try {
    const q = query(
      collection(db, COLLECTIONS.before),
      orderBy('submittedAt', 'desc'),
      limit(ADMIN_FETCH_LIMIT)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapBeforeDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTIONS.before);
  }
}

export async function fetchAfterSurveys(): Promise<AfterSurveyRecord[]> {
  if (!isFirebaseConfigured || !db) {
    throw new Error(firebaseConfigError || 'Firebase is not configured.');
  }
  if (!auth?.currentUser) {
    throw new Error('Administrator authentication is required.');
  }
  try {
    const q = query(
      collection(db, COLLECTIONS.after),
      orderBy('submittedAt', 'desc'),
      limit(ADMIN_FETCH_LIMIT)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapAfterDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTIONS.after);
  }
}

export async function fetchFeedbackEntries(): Promise<FeedbackRecord[]> {
  if (!isFirebaseConfigured || !db) {
    throw new Error(firebaseConfigError || 'Firebase is not configured.');
  }
  if (!auth?.currentUser) {
    throw new Error('Administrator authentication is required.');
  }
  try {
    const q = query(
      collection(db, COLLECTIONS.feedback),
      orderBy('submittedAt', 'desc'),
      limit(ADMIN_FETCH_LIMIT)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapFeedbackDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTIONS.feedback);
  }
}

function mapIssueReportDoc(snap: QueryDocumentSnapshot<DocumentData>): IssueReportRecord {
  const data = snap.data();
  const pageOrSection = (REPORT_PAGE_OPTIONS as readonly string[]).includes(data.pageOrSection)
    ? (data.pageOrSection as ReportPageSection)
    : 'other';
  const issueType = (REPORT_ISSUE_TYPE_OPTIONS as readonly string[]).includes(data.issueType)
    ? (data.issueType as ReportIssueType)
    : 'other';
  return {
    id: snap.id,
    language: isSupportedLanguage(data.language) ? data.language : 'en',
    pageOrSection,
    issueType,
    description: typeof data.description === 'string' ? data.description : '',
    referenceUrl: typeof data.referenceUrl === 'string' ? data.referenceUrl : '',
    status: 'open',
    submittedAt: mapTimestamp(data.submittedAt),
    clientSubmittedAt: typeof data.clientSubmittedAt === 'string' ? data.clientSubmittedAt : '',
    appVersion: '1.0.0',
  };
}

export async function fetchIssueReports(): Promise<IssueReportRecord[]> {
  if (!isFirebaseConfigured || !db) {
    throw new Error(firebaseConfigError || 'Firebase is not configured.');
  }
  if (!auth?.currentUser) {
    throw new Error('Administrator authentication is required.');
  }
  try {
    const q = query(
      collection(db, COLLECTIONS.reports),
      orderBy('submittedAt', 'desc'),
      limit(ADMIN_FETCH_LIMIT)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapIssueReportDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTIONS.reports);
  }
}

export function formatRecordDate(record: {
  submittedAt: Timestamp | null;
  clientSubmittedAt: string;
}): string {
  try {
    const date = record.submittedAt
      ? record.submittedAt.toDate()
      : record.clientSubmittedAt
        ? new Date(record.clientSubmittedAt)
        : null;
    if (!date || Number.isNaN(date.getTime())) {
      return 'Pending sync';
    }
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return 'Pending sync';
  }
}
