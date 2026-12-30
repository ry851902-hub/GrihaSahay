import type {
  EaseOfUnderstanding,
  MostHelpfulFeature,
  PaidOnlineBefore,
  PrimaryChallenge,
  SupportedLanguage,
  WillUseOfficialPortal,
  YesNo,
  YesSomewhatNo,
} from '../types/models';

export interface GuideFaqItem {
  question: string;
  answer: string;
}

export interface TranslationSchema {
  meta: {
    brandName: string;
    tagline: string;
    projectTitle: string;
    institution: string;
    department: string;
    academicYear: string;
    course: string;
    guide: string;
    teamLabel: string;
    teamMembers: {
      name: string;
      usn: string;
    }[];
  };
  nav: {
    home: string;
    guide: string;
    beforeSurvey: string;
    afterSurvey: string;
    feedback: string;
    poster: string;
    announcements: string;
    privacy: string;
    report: string;
    searchOpen: string;
    skipToContent: string;
    adminLogin: string;
    menuOpen: string;
    menuClose: string;
    languageLabel: string;
  };
  disclaimer: {
    bannerTitle: string;
    bannerText: string;
    firebaseUnconfiguredTitle: string;
    firebaseUnconfiguredText: string;
  };
  common: {
    required: string;
    optional: string;
    submit: string;
    submitting: string;
    backToHome: string;
    stayHere: string;
    openPortal: string;
    officialPortalBadge: string;
    stepOf: string;
    answeredCount: string;
    clearErrorPrefix: string;
    submitErrorTitle: string;
    retry: string;
    loading: string;
    yes: string;
    somewhat: string;
    no: string;
    next: string;
    back: string;
    skip: string;
    tapToAdvance: string;
    pressEnterHint: string;
    reviewSubmitTitle: string;
    reviewSubmitHint: string;
  };
  home: {
    kicker: string;
    heroTitle: string;
    heroSubtitle: string;
    primaryCta: string;
    secondaryCta: string;
    journeyTitle: string;
    journeySteps: {
      number: string;
      title: string;
      description: string;
    }[];
    actionsTitle: string;
    actionsSubtitle: string;
    cards: {
      guideTitle: string;
      guideDesc: string;
      guideAction: string;
      beforeTitle: string;
      beforeDesc: string;
      beforeAction: string;
      afterTitle: string;
      afterDesc: string;
      afterAction: string;
      portalTitle: string;
      portalDesc: string;
      portalAction: string;
      feedbackTitle: string;
      feedbackDesc: string;
      feedbackAction: string;
      posterTitle: string;
      posterDesc: string;
      posterAction: string;
    };
    trustNoteTitle: string;
    trustNoteText: string;
    quickStartNew: string;
    quickStartExplore: string;
    quickStartPortal: string;
    stepJumpLabel: string;
    heroImageCaption: string;
    heroBrandTitle: string;
    heroTagline: string;
    askAiCta: string;
    visitPortalButton: string;
    whyMattersTitle: string;
    whyMattersSubtitle: string;
    whyMattersItems: {
      index: string;
      title: string;
      description: string;
    }[];
    aiIntroTitle: string;
    aiIntroSubtitle: string;
    aiIntroCta: string;
    aboutTitle: string;
    aboutSubtitle: string;
    aboutDescription: string;
    aboutTeamTitle: string;
    aboutInstitutionLabel: string;
    aboutDepartmentLabel: string;
    aboutCourseLabel: string;
    aboutGuideLabel: string;
    singleLangNote: string;
    announcementsPreviewTitle: string;
    announcementsPreviewSubtitle: string;
    announcementsViewAll: string;
  };
  guide: {
    pageTitle: string;
    pageSubtitle: string;
    disclaimerBoxTitle: string;
    disclaimerBoxText: string;
    module1Title: string;
    module1Body: string;
    module1Points: string[];
    module2Title: string;
    module2Body: string;
    module2Checklist: string[];
    module2Note: string;
    module3Title: string;
    module3Body: string;
    module3Steps: {
      step: string;
      title: string;
      detail: string;
    }[];
    module4Title: string;
    module4Tips: string[];
    module5Title: string;
    faqs: GuideFaqItem[];
    portalCardTitle: string;
    portalCardText: string;
    portalCardUrlLabel: string;
    portalCardCta: string;
    nextCtaTitle: string;
    nextCtaText: string;
    nextCtaButton: string;
    expandStepHint: string;
    collapseStepHint: string;
    mythsTitle: string;
    mythsSubtitle: string;
    mythBadge: string;
    realityBadge: string;
    tapToFlip: string;
    myths: {
      myth: string;
      reality: string;
    }[];
    sampleReceiptTitle: string;
    sampleReceiptSubtitle: string;
    sampleReceiptWatermark: string;
    sampleReceiptHint: string;
    sampleReceiptHeader: string;
    sampleReceiptSubheader: string;
    sampleReceiptFields: {
      id: 'pid' | 'sas' | 'owner' | 'ward' | 'verify';
      pin: string;
      label: string;
      sampleValue: string;
      explanation: string;
    }[];
    chapterLabels: {
      basics: string;
      receipt: string;
      steps: string;
      safety: string;
      faq: string;
      myths: string;
    };
    scamCheck: {
      title: string;
      subtitle: string;
      safeLabel: string;
      scamLabel: string;
      correctBadge: string;
      incorrectBadge: string;
      nextLabel: string;
      resetLabel: string;
      scorePrefix: string;
      scenarios: {
        message: string;
        isSafe: boolean;
        explanation: string;
      }[];
    };
  };
  modal: {
    title: string;
    badge: string;
    description: string;
    urlLabel: string;
    safetyNote: string;
    cancel: string;
    proceed: string;
    closeAria: string;
  };
  beforeSurvey: {
    pageTitle: string;
    pageSubtitle: string;
    badge: string;
    alreadySubmittedTitle: string;
    alreadySubmittedText: string;
    submitAnotherResident: string;
    wardLabel: string;
    wardPlaceholder: string;
    q1: string;
    q2: string;
    q3: string;
    q4: string;
    q4Low: string;
    q4High: string;
    q5: string;
    q6: string;
    yesSomewhatNo: Record<YesSomewhatNo, string>;
    yesNo: Record<YesNo, string>;
    paidOnlineOptions: Record<PaidOnlineBefore, string>;
    challengeOptions: Record<PrimaryChallenge, string>;
    validationMissing: string;
    validationSummary: string;
    submitButton: string;
    successTitle: string;
    successText: string;
    successScoreLabel: string;
    successNextCta: string;
    successRecordNote: string;
  };
  afterSurvey: {
    pageTitle: string;
    pageSubtitle: string;
    badge: string;
    alreadySubmittedTitle: string;
    alreadySubmittedText: string;
    submitAnotherResident: string;
    wardLabel: string;
    wardPlaceholder: string;
    q1: string;
    q2: string;
    q3: string;
    q4: string;
    q4Low: string;
    q4High: string;
    q5: string;
    q6: string;
    yesSomewhatNo: Record<YesSomewhatNo, string>;
    yesNo: Record<YesNo, string>;
    willUseOptions: Record<WillUseOfficialPortal, string>;
    helpfulFeatureOptions: Record<MostHelpfulFeature, string>;
    validationMissing: string;
    validationSummary: string;
    submitButton: string;
    successTitle: string;
    successText: string;
    successScoreLabel: string;
    successNextCta: string;
    successRecordNote: string;
  };
  feedback: {
    pageTitle: string;
    pageSubtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    wardLabel: string;
    wardPlaceholder: string;
    overallRatingLabel: string;
    easeLabel: string;
    easeOptions: Record<EaseOfUnderstanding, string>;
    languageClarityLabel: string;
    suggestionsLabel: string;
    suggestionsPlaceholder: string;
    charCountSuffix: string;
    ratingAriaPrefix: string;
    validationRating: string;
    validationEase: string;
    validationSuggestionsMin: string;
    validationSuggestionsMax: string;
    validationSummary: string;
    submitButton: string;
    successTitle: string;
    successText: string;
    successNextCta: string;
    submitAnother: string;
  };
  poster: {
    pageTitle: string;
    pageSubtitle: string;
    tabQr: string;
    tabPoster: string;
    urlLabel: string;
    urlPlaceholder: string;
    urlHelp: string;
    urlInvalid: string;
    resetUrl: string;
    localPreviewWarningTitle: string;
    localPreviewWarningText: string;
    qrCardTitle: string;
    qrCardSubtitle: string;
    downloadQr: string;
    posterCardTitle: string;
    posterCardSubtitle: string;
    posterLangHint: string;
    downloadPoster: string;
    printPoster: string;
    canvasHeaderBadge: string;
    canvasHeadline: string;
    canvasSubheadline: string;
    canvasStepsTitle: string;
    canvasStep1: string;
    canvasStep2: string;
    canvasStep3: string;
    canvasScanLabel: string;
    canvasDisclaimerLine1: string;
    canvasDisclaimerLine2: string;
    canvasCredit: string;
  };
  footer: {
    aboutText: string;
    disclaimerTitle: string;
    disclaimerText: string;
    quickLinksTitle: string;
    academicTitle: string;
    officialLinkLabel: string;
    copyright: string;
  };
  admin: {
    loginTitle: string;
    loginSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    showPassword: string;
    hidePassword: string;
    signInButton: string;
    signingIn: string;
    noRegistrationNote: string;
    backToPublic: string;
  };
  notFound: {
    code: string;
    title: string;
    description: string;
    button: string;
  };
  chat: {
    launcherLabel: string;
    launcherAria: string;
    closeAria: string;
    title: string;
    subtitle: string;
    disclaimer: string;
    welcomeTitle: string;
    welcomeBody: string;
    starterPrompts: string[];
    inputPlaceholder: string;
    inputAria: string;
    sendAria: string;
    clearAria: string;
    autoSpeakLabel: string;
    autoSpeakOn: string;
    autoSpeakOff: string;
    micStartAria: string;
    micStopAria: string;
    micRecordingLabel: string;
    micTranscribingLabel: string;
    thinkingLabel: string;
    listenButton: string;
    stopAudioButton: string;
    loadingAudioButton: string;
    userLabel: string;
    assistantLabel: string;
    errorGeneric: string;
    errorMicDenied: string;
    errorMicUnsupported: string;
    errorTranscribe: string;
    errorTts: string;
  };
  search: {
    buttonLabel: string;
    dialogTitle: string;
    placeholder: string;
    emptyHint: string;
    noResults: string;
    shortcutHint: string;
    closeAria: string;
    categories: {
      guide: string;
      faq: string;
      myth: string;
      announcement: string;
      page: string;
    };
  };
  announcements: {
    pageTitle: string;
    pageSubtitle: string;
    verifiedBadge: string;
    officialSourceLabel: string;
    publishedDateLabel: string;
    verifiedOnLabel: string;
    lastCheckedLabel: string;
    refreshButton: string;
    refreshingButton: string;
    refreshError: string;
    emptyTitle: string;
    emptyBody: string;
    emptyCta: string;
    cacheNotice: string;
    automationNoteTitle: string;
    automationNoteText: string;
    reportOutdatedLink: string;
    categories: {
      portal_update: string;
      tax_notice: string;
      rebate_scheme: string;
      civic_alert: string;
      general: string;
    };
  };
  privacy: {
    pageTitle: string;
    pageSubtitle: string;
    lastUpdated: string;
    sections: {
      title: string;
      body: string;
      bullets: string[];
    }[];
    portalCta: string;
    reportCta: string;
  };
  report: {
    pageTitle: string;
    pageSubtitle: string;
    pageLabel: string;
    issueTypeLabel: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    referenceUrlLabel: string;
    referenceUrlPlaceholder: string;
    referenceUrlHint: string;
    validationPage: string;
    validationIssueType: string;
    validationDescriptionMin: string;
    validationDescriptionMax: string;
    validationUrl: string;
    validationSummary: string;
    submitButton: string;
    successTitle: string;
    successText: string;
    submitAnother: string;
    pageOptions: {
      guide: string;
      announcements: string;
      faq: string;
      chatbot: string;
      survey: string;
      poster: string;
      other: string;
    };
    issueTypeOptions: {
      outdated_info: string;
      incorrect_detail: string;
      broken_link: string;
      translation_error: string;
      accessibility: string;
      other: string;
    };
  };
}

export const LANGUAGE_META: Record<SupportedLanguage, { short: string; native: string }> = {
  en: { short: 'EN', native: 'English' },
  hi: { short: 'हिंदी', native: 'हिंदी' },
  kn: { short: 'ಕನ್ನಡ', native: 'ಕನ್ನಡ' },
};
