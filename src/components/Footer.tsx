import { ArrowUpRight, Home as HomeIcon, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

interface FooterProps {
  onOpenPortalModal: () => void;
}

export function Footer({ onOpenPortalModal }: FooterProps) {
  const { t } = useLanguage();

  return (
    <footer className="mt-20 border-t border-[#E5E2DC] bg-[#FFFFFF]">
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-12 sm:px-6 lg:px-8 lg:pt-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F2744] text-white"
              >
                <HomeIcon className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="leading-tight">
                <h2 className="font-display text-base font-bold tracking-[-0.02em] text-[#1C1F24]">
                  {t.meta.brandName}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#6B727C]">
                  {t.meta.tagline}
                </p>
              </div>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[#4E545E]">
              {t.footer.aboutText}
            </p>
            <div className="rounded-lg border border-[#E5E2DC] bg-[#FAF9F6] px-4 py-3 text-xs leading-relaxed text-[#4E545E]">
              <p className="font-display font-semibold text-[#1C1F24]">
                {t.footer.disclaimerTitle}
              </p>
              <p className="mt-1">{t.footer.disclaimerText}</p>
            </div>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h3 className="text-xs font-semibold tracking-[0.04em] text-[#6B727C]">
              {t.footer.quickLinksTitle}
            </h3>
            <ul className="space-y-1 text-sm font-medium text-[#3C4149]">
              <li>
                <Link to="/guide" className="inline-flex min-h-[34px] items-center hover:text-[#0F2744] hover:underline hover:underline-offset-4">
                  {t.nav.guide}
                </Link>
              </li>
              <li>
                <Link to="/announcements" className="inline-flex min-h-[34px] items-center hover:text-[#0F2744] hover:underline hover:underline-offset-4">
                  {t.nav.announcements}
                </Link>
              </li>
              <li>
                <Link to="/survey/before" className="inline-flex min-h-[34px] items-center hover:text-[#0F2744] hover:underline hover:underline-offset-4">
                  {t.nav.beforeSurvey}
                </Link>
              </li>
              <li>
                <Link to="/survey/after" className="inline-flex min-h-[34px] items-center hover:text-[#0F2744] hover:underline hover:underline-offset-4">
                  {t.nav.afterSurvey}
                </Link>
              </li>
              <li>
                <Link to="/feedback" className="inline-flex min-h-[34px] items-center hover:text-[#0F2744] hover:underline hover:underline-offset-4">
                  {t.nav.feedback}
                </Link>
              </li>
              <li>
                <Link to="/poster" className="inline-flex min-h-[34px] items-center hover:text-[#0F2744] hover:underline hover:underline-offset-4">
                  {t.nav.poster}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="inline-flex min-h-[34px] items-center hover:text-[#0F2744] hover:underline hover:underline-offset-4">
                  {t.nav.privacy}
                </Link>
              </li>
              <li>
                <Link to="/report" className="inline-flex min-h-[34px] items-center hover:text-[#0F2744] hover:underline hover:underline-offset-4">
                  {t.nav.report}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPortalModal}
                  className="inline-flex min-h-[34px] items-center gap-1.5 text-left font-semibold text-[#1B6B50] hover:underline hover:underline-offset-4"
                >
                  <span>{t.footer.officialLinkLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-4">
            <h3 className="text-xs font-semibold tracking-[0.04em] text-[#6B727C]">
              {t.footer.academicTitle}
            </h3>
            <p className="font-display text-sm font-semibold text-[#1C1F24]">
              {t.meta.projectTitle}
            </p>
            <dl className="space-y-1.5 border-t border-[#E5E2DC] pt-3 text-xs leading-relaxed text-[#4E545E]">
              <div>{t.meta.institution}</div>
              <div>{t.meta.department}</div>
              <div className="font-mono text-[11px] font-medium text-[#1C1F24]">
                {t.meta.academicYear} · {t.meta.course}
              </div>
              <div>{t.meta.guide}</div>
              <div className="pt-1.5">
                <span className="font-semibold text-[#1C1F24]">{t.meta.teamLabel}:</span>
                <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-[#4E545E] tabular-nums">
                  {t.meta.teamMembers.map((member) => (
                    <li key={member.usn}>
                      {member.name} · {member.usn}
                    </li>
                  ))}
                </ul>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[#E5E2DC] pt-6 text-xs text-[#6B727C] sm:flex-row sm:items-center sm:justify-between">
          <p>{t.footer.copyright}</p>
          <Link
            to="/admin/login"
            className="swiss-tap inline-flex min-h-[38px] items-center gap-2 self-start rounded-lg border border-[#E5E2DC] bg-[#FAF9F6] px-3.5 py-1.5 text-xs font-medium text-[#3C4149] transition-colors hover:border-[#0F2744] hover:bg-[#0F2744] hover:text-white sm:self-auto"
          >
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.nav.adminLogin}</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
