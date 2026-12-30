import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  MessageSquare,
  Newspaper,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { OFFICIAL_BBMP_PORTAL_URL } from '../config/surveyConfig';
import { useChat } from '../contexts/ChatContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { fetchVerifiedAnnouncements } from '../services/announcementsService';
import type { OfficialAnnouncementRecord } from '../types/models';
import { isOfficialGovUrl } from '../utils/announcementValidation';

interface HomeProps {
  onOpenPortalModal: () => void;
}

const HERO_IMAGE_URL = '/src/assets/images/civic_hero_illustration_1798579581795.jpg';
const DESK_IMAGE_URL = '/src/assets/images/community_digital_literacy_1798573717532.jpg';

function formatShortDate(iso: string, lang: string): string {
  const dt = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const locale = lang === 'hi' ? 'hi-IN' : lang === 'kn' ? 'kn-IN' : 'en-IN';
  return new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(dt);
}

export function Home({ onOpenPortalModal }: HomeProps) {
  const { language, t } = useLanguage();
  const { openChat } = useChat();
  const [activeJourneyIdx, setActiveJourneyIdx] = useState(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [deskImgFailed, setDeskImgFailed] = useState(false);
  const [latestUpdates, setLatestUpdates] = useState<OfficialAnnouncementRecord[]>([]);

  const purposeReveal = useScrollReveal<HTMLElement>();
  const featuresReveal = useScrollReveal<HTMLElement>();
  const newsReveal = useScrollReveal<HTMLElement>();
  const journeyReveal = useScrollReveal<HTMLElement>();
  const aboutReveal = useScrollReveal<HTMLElement>();

  useEffect(() => {
    let active = true;
    void fetchVerifiedAnnouncements().then((res) => {
      if (!active) return;
      setLatestUpdates(
        res.announcements
          .filter((item) => item.verified && isOfficialGovUrl(item.sourceUrl))
          .slice(0, 4)
      );
    });
    return () => {
      active = false;
    };
  }, []);

  const activeStep = t.home.journeySteps[activeJourneyIdx] ?? t.home.journeySteps[0];

  const getStepAction = (idx: number) => {
    if (idx === 1) return { to: '/survey/before', label: t.home.cards.beforeAction };
    if (idx === 2) return { to: '/guide', label: t.home.cards.guideAction };
    if (idx === 3) return { to: '/survey/after', label: t.home.cards.afterAction };
    return null;
  };

  const stepAction = getStepAction(activeJourneyIdx);

  const featureCards = [
    {
      key: 'guide',
      to: '/guide',
      icon: BookOpen,
      title: t.home.cards.guideTitle,
      desc: t.home.cards.guideDesc,
      action: t.home.cards.guideAction,
      accent: 'text-[#0F2744] bg-[#EEF2F6]',
    },
    {
      key: 'updates',
      to: '/announcements',
      icon: Newspaper,
      title: t.home.announcementsPreviewTitle,
      desc: t.home.announcementsPreviewSubtitle,
      action: t.home.announcementsViewAll,
      accent: 'text-[#1B6B50] bg-[#EDF6F2]',
    },
    {
      key: 'before',
      to: '/survey/before',
      icon: ClipboardList,
      title: t.home.cards.beforeTitle,
      desc: t.home.cards.beforeDesc,
      action: t.home.cards.beforeAction,
      accent: 'text-[#0F2744] bg-[#EEF2F6]',
    },
    {
      key: 'after',
      to: '/survey/after',
      icon: ClipboardCheck,
      title: t.home.cards.afterTitle,
      desc: t.home.cards.afterDesc,
      action: t.home.cards.afterAction,
      accent: 'text-[#1B6B50] bg-[#EDF6F2]',
    },
    {
      key: 'feedback',
      to: '/feedback',
      icon: MessageSquare,
      title: t.home.cards.feedbackTitle,
      desc: t.home.cards.feedbackDesc,
      action: t.home.cards.feedbackAction,
      accent: 'text-[#0F2744] bg-[#EEF2F6]',
    },
    {
      key: 'poster',
      to: '/poster',
      icon: QrCode,
      title: t.home.cards.posterTitle,
      desc: t.home.cards.posterDesc,
      action: t.home.cards.posterAction,
      accent: 'text-[#0F2744] bg-[#EEF2F6]',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-8 sm:px-6 sm:py-12 lg:space-y-20 lg:px-8">
      <DisclaimerBanner />

      {/* 1. EDITORIAL HERO */}
      <section
        aria-label={t.home.kicker}
        className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12"
      >
        <div className="animate-fade-up space-y-6 lg:col-span-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-[0.04em] text-[#1B6B50]">
              {t.home.kicker}
            </p>
            <h1 className="font-display text-3xl font-bold leading-[1.12] tracking-[-0.025em] text-[#1C1F24] sm:text-4xl lg:text-[2.875rem]">
              {t.meta.tagline}
            </h1>
            <p className="max-w-[52ch] text-[15px] leading-[1.68] text-[#4E545E] sm:text-base">
              {t.home.heroSubtitle}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to="/guide"
              className="swiss-btn-primary inline-flex min-h-[48px] items-center justify-center gap-2 px-6 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2"
            >
              <span>{t.home.primaryCta}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>

            <button
              type="button"
              data-testid="home-official-portal-btn"
              onClick={onOpenPortalModal}
              className="civic-btn-emerald inline-flex min-h-[48px] items-center justify-center gap-2 px-6 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] focus-visible:ring-offset-2"
            >
              <span>{t.home.visitPortalButton}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E5E2DC] pt-5 text-sm">
            <Link
              to="/survey/before"
              className="font-medium text-[#3C4149] underline-offset-4 transition-colors hover:text-[#0F2744] hover:underline"
            >
              {t.home.quickStartNew}
            </Link>
            <span aria-hidden="true" className="text-[#D1CCC2]">
              ·
            </span>
            <button
              type="button"
              data-testid="hero-ask-ai-btn"
              onClick={() => openChat()}
              className="font-medium text-[#3C4149] underline-offset-4 transition-colors hover:text-[#0F2744] hover:underline"
            >
              {t.home.askAiCta}
            </button>
            <span aria-hidden="true" className="hidden text-[#D1CCC2] sm:inline">
              ·
            </span>
            <span className="w-full font-mono text-xs text-[#6B727C] sm:w-auto">
              {OFFICIAL_BBMP_PORTAL_URL.replace(/^https?:\/\//, '')}
            </span>
          </div>
        </div>

        <figure className="animate-fade-up lg:col-span-6" style={{ animationDelay: '70ms' }}>
          <div className="overflow-hidden rounded-xl border border-[#E5E2DC] bg-[#F7F5F0]">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE_URL}
                alt="Illustration of a modern Bengaluru home connected to a digital property-tax checklist and QR code"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="aspect-[4/3] w-full object-cover object-center"
              />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center bg-[#EEF2F6] text-[#0F2744]">
                <ShieldCheck className="h-10 w-10" aria-hidden="true" />
              </div>
            )}
          </div>
          <figcaption className="mt-2.5 text-xs text-[#6B727C]">
            {t.home.heroImageCaption}
          </figcaption>
        </figure>
      </section>

      {/* 2. PROBLEM · SOLUTION · BENEFITS */}
      <section
        ref={purposeReveal.ref}
        aria-labelledby="why-matters-heading"
        className={`reveal ${purposeReveal.visible ? 'reveal-visible' : ''} border-t border-b border-[#E5E2DC] py-10`}
      >
        <div className="mb-8 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
          <h2
            id="why-matters-heading"
            className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24]"
          >
            {t.home.whyMattersTitle}
          </h2>
          <p className="text-sm text-[#6B727C]">{t.home.whyMattersSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-0">
          {t.home.whyMattersItems.map((item, idx) => (
            <div
              key={item.index}
              className="flex flex-col gap-2 md:border-r md:border-[#E5E2DC] md:px-7 md:first:pl-0 md:last:border-r-0 md:last:pr-0"
            >
              <span
                className={`font-sans text-xs font-semibold tabular-nums ${
                  idx === 1 ? 'text-[#0F2744]' : idx === 2 ? 'text-[#1B6B50]' : 'text-[#8C5A16]'
                }`}
              >
                {item.index}
              </span>
              <h3 className="font-display text-lg font-semibold text-[#1C1F24]">
                {item.title}
              </h3>
              <p className="max-w-[42ch] text-sm leading-[1.65] text-[#4E545E]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. BALANCED 3×2 FEATURES GRID */}
      <section
        ref={featuresReveal.ref}
        aria-labelledby="actions-heading"
        className={`reveal ${featuresReveal.visible ? 'reveal-visible' : ''} space-y-6`}
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <h2
            id="actions-heading"
            className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24]"
          >
            {t.home.actionsTitle}
          </h2>
          <p className="text-sm text-[#6B727C]">{t.home.actionsSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featureCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.key}
                to={card.to}
                className="civic-card-hover group flex h-full flex-col justify-between p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744]"
              >
                <div className="space-y-4">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${card.accent}`}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-semibold text-[#1C1F24]">
                      {card.title}
                    </h3>
                    <p className="text-sm leading-[1.65] text-[#4E545E]">
                      {card.desc}
                    </p>
                  </div>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2744]">
                  <span>{card.action}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. NEWS-STYLE OFFICIAL UPDATES SECTION */}
      <section
        ref={newsReveal.ref}
        aria-labelledby="home-updates-heading"
        className={`reveal ${newsReveal.visible ? 'reveal-visible' : ''} space-y-5`}
      >
        <div className="flex flex-col gap-2 border-b border-[#1C1F24] pb-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="home-updates-heading"
              className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24]"
            >
              {t.home.announcementsPreviewTitle}
            </h2>
            <p className="mt-1 text-sm text-[#4E545E]">
              {t.home.announcementsPreviewSubtitle}
            </p>
          </div>
          <Link
            to="/announcements"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#0F2744] hover:underline hover:underline-offset-4"
          >
            <span>{t.home.announcementsViewAll}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {latestUpdates.length > 0 ? (
          <div className="divide-y divide-[#E5E2DC] border-b border-[#E5E2DC]">
            {latestUpdates.map((item) => (
              <article
                key={item.id}
                className="grid grid-cols-1 gap-3 py-5 md:grid-cols-12 md:items-baseline md:gap-6"
              >
                <div className="flex items-center gap-3 md:col-span-3 md:flex-col md:items-start md:gap-1">
                  <time className="font-mono text-xs text-[#6B727C] tabular-nums">
                    {formatShortDate(item.publishedDate, language)}
                  </time>
                  <span className="text-xs font-semibold text-[#1B6B50]">
                    {t.announcements.categories[item.category]}
                  </span>
                </div>

                <div className="space-y-1.5 md:col-span-7">
                  <h3 className="font-display text-base font-semibold leading-snug text-[#1C1F24] sm:text-lg">
                    {item.title[language] || item.title.en}
                  </h3>
                  <p className="line-clamp-2 max-w-[62ch] text-sm leading-[1.65] text-[#4E545E]">
                    {item.summary[language] || item.summary.en}
                  </p>
                </div>

                <div className="md:col-span-2 md:text-right">
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2744] hover:underline hover:underline-offset-4"
                  >
                    <span className="truncate">{item.sourceName}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3 border-b border-[#E5E2DC] py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#1C1F24]">{t.announcements.emptyTitle}</p>
              <p className="max-w-2xl text-sm text-[#6B727C]">{t.announcements.emptyBody}</p>
            </div>
            <button
              type="button"
              onClick={onOpenPortalModal}
              className="swiss-btn-secondary inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold"
            >
              <span>{t.announcements.emptyCta}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* 5. HOW IT WORKS + ASSISTANT */}
      <section
        ref={journeyReveal.ref}
        aria-labelledby="journey-heading"
        className={`reveal ${journeyReveal.visible ? 'reveal-visible' : ''} grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10`}
      >
        {/* Left: Compact 4-Step Interactive Walkthrough */}
        <div className="civic-card flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
          <div className="space-y-5">
            <div className="flex items-baseline justify-between gap-2 border-b border-[#E5E2DC] pb-4">
              <h2
                id="journey-heading"
                className="font-display text-xl font-bold tracking-[-0.02em] text-[#1C1F24]"
              >
                {t.home.journeyTitle}
              </h2>
              <span className="font-sans text-xs font-semibold text-[#6B727C] tabular-nums">
                0{activeJourneyIdx + 1} / 0{t.home.journeySteps.length}
              </span>
            </div>

            <div
              role="tablist"
              aria-label={t.home.journeyTitle}
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {t.home.journeySteps.map((step, idx) => {
                const isActive = idx === activeJourneyIdx;
                return (
                  <button
                    key={step.number}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    data-testid={`journey-step-${idx}`}
                    onClick={() => setActiveJourneyIdx(idx)}
                    className={`swiss-tap rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
                      isActive
                        ? 'border-[#0F2744] bg-[#0F2744] text-white'
                        : 'border-[#E5E2DC] bg-[#FAF9F6] text-[#3C4149] hover:border-[#D1CCC2] hover:bg-[#F3F1EC]'
                    }`}
                  >
                    <span
                      className={`block font-sans text-[11px] font-semibold tabular-nums ${
                        isActive ? 'text-[#DCE5EE]' : 'text-[#6B727C]'
                      }`}
                    >
                      {step.number}
                    </span>
                    <span className="mt-1 block truncate text-xs font-semibold">
                      {step.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeStep && (
              <div
                key={activeStep.number}
                data-testid="journey-spotlight"
                className="animate-fade-up grid grid-cols-1 items-center gap-5 pt-2 sm:grid-cols-12"
              >
                <div className="space-y-3 sm:col-span-7">
                  <h3 className="font-display text-lg font-semibold text-[#1C1F24]">
                    {activeStep.title}
                  </h3>
                  <p className="max-w-[52ch] text-sm leading-[1.65] text-[#4E545E]">
                    {activeStep.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    {stepAction ? (
                      <Link
                        to={stepAction.to}
                        className="swiss-btn-primary inline-flex min-h-[40px] items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                      >
                        <span>{stepAction.label}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : (
                      <p className="text-xs leading-relaxed text-[#6B727C]">
                        {t.home.singleLangNote}
                      </p>
                    )}
                    {activeJourneyIdx < t.home.journeySteps.length - 1 && (
                      <button
                        type="button"
                        onClick={() => setActiveJourneyIdx((prev) => prev + 1)}
                        className="swiss-btn-secondary inline-flex min-h-[40px] items-center gap-1 px-3.5 py-2 text-xs font-semibold"
                      >
                        <span>{t.common.next}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-hidden rounded-lg border border-[#E5E2DC] bg-[#F3F1EC] sm:col-span-5">
                  {!deskImgFailed ? (
                    <img
                      src={DESK_IMAGE_URL}
                      alt="Resident reading digital house-tax guide on a phone and notebook"
                      referrerPolicy="no-referrer"
                      onError={() => setDeskImgFailed(true)}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center text-[#0F2744]">
                      <BookOpen className="h-8 w-8" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Calm Tax Sahay Assistant Card */}
        <div className="civic-card flex flex-col justify-between gap-5 p-6 sm:p-7 lg:col-span-5">
          <div className="space-y-2.5">
            <p className="font-mono text-xs text-[#1B6B50]">EN · हिंदी · ಕನ್ನಡ</p>
            <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[#1C1F24]">
              {t.home.aiIntroTitle}
            </h2>
            <p className="text-sm leading-relaxed text-[#4E545E]">
              {t.home.aiIntroSubtitle}
            </p>
          </div>

          <div className="divide-y divide-[#E5E2DC] border-t border-b border-[#E5E2DC]">
            {t.chat.starterPrompts.slice(0, 3).map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => openChat(prompt)}
                className="group flex w-full items-center justify-between gap-3 py-3 text-left text-sm font-medium text-[#1C1F24] transition-colors hover:text-[#0F2744]"
              >
                <span>{prompt}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-[#6B727C] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F2744]"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="ai-intro-open-btn"
            onClick={() => openChat()}
            className="swiss-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold"
          >
            <span>{t.home.aiIntroCta}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 6. ABOUT PROJECT & TEAM */}
      <section
        ref={aboutReveal.ref}
        id="about"
        aria-labelledby="about-heading"
        className={`reveal ${aboutReveal.visible ? 'reveal-visible' : ''} border-t border-[#E5E2DC] pt-12`}
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-4 lg:col-span-6">
            <p className="text-xs font-semibold tracking-[0.04em] text-[#1B6B50]">
              {t.home.aboutSubtitle}
            </p>
            <h2
              id="about-heading"
              className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24]"
            >
              {t.home.aboutTitle}
            </h2>
            <p className="max-w-[58ch] text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]">
              {t.home.aboutDescription}
            </p>

            <dl className="grid grid-cols-1 gap-4 border-t border-[#E5E2DC] pt-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#6B727C]">{t.home.aboutInstitutionLabel}</dt>
                <dd className="mt-0.5 font-semibold text-[#1C1F24]">{t.meta.institution}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B727C]">{t.home.aboutDepartmentLabel}</dt>
                <dd className="mt-0.5 font-semibold text-[#1C1F24]">{t.meta.department}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B727C]">{t.home.aboutCourseLabel}</dt>
                <dd className="mt-0.5 font-mono text-xs font-medium text-[#1C1F24]">
                  {t.meta.academicYear} · {t.meta.course}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B727C]">{t.home.aboutGuideLabel}</dt>
                <dd className="mt-0.5 font-semibold text-[#1C1F24]">
                  {t.meta.guide.replace(/^[^:：]+[:：]\s*/, '')}
                </dd>
              </div>
            </dl>
          </div>

          <div className="space-y-3 lg:col-span-6">
            <h3 className="text-xs font-semibold tracking-[0.04em] text-[#6B727C]">
              {t.home.aboutTeamTitle}
            </h3>
            <div className="divide-y divide-[#E5E2DC] rounded-xl border border-[#E5E2DC] bg-[#FFFFFF]">
              {t.meta.teamMembers.map((member, idx) => (
                <div
                  key={member.usn}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-sans text-xs font-semibold text-[#6B727C] tabular-nums">
                      0{idx + 1}
                    </span>
                    <span className="truncate font-display text-sm font-semibold text-[#1C1F24]">
                      {member.name}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-medium text-[#4E545E] tabular-nums">
                    {member.usn}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. QUIET OFFICIAL PORTAL CLOSING BAND */}
      <section className="flex flex-col gap-5 rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EDF6F2] text-[#1B6B50]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-[#1C1F24]">
              {t.home.trustNoteTitle}
            </h2>
            <p className="max-w-[65ch] text-sm leading-[1.65] text-[#4E545E]">
              {t.home.trustNoteText}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPortalModal}
          className="civic-btn-emerald inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] focus-visible:ring-offset-2"
        >
          <span>{t.home.visitPortalButton}</span>
          <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
