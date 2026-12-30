import { useState } from 'react';
import { Home as HomeIcon, Menu, Search, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { LanguageSelector } from './LanguageSelector';

interface NavbarProps {
  onOpenSearch: () => void;
}

export function Navbar({ onOpenSearch }: NavbarProps) {
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/guide', label: t.nav.guide, end: false },
    { to: '/announcements', label: t.nav.announcements, end: false },
    { to: '/survey/before', label: t.nav.beforeSurvey, end: false },
    { to: '/survey/after', label: t.nav.afterSurvey, end: false },
    { to: '/feedback', label: t.nav.feedback, end: false },
    { to: '/poster', label: t.nav.poster, end: false },
  ];

  const closeMenu = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E2DC] bg-[#FFFFFF]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-5 sm:px-6 lg:px-8">
        {/* Left: TAX SAHAY logo mark & tagline */}
        <Link
          to="/"
          onClick={closeMenu}
          className="swiss-tap inline-flex min-h-[44px] shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F2744] text-white"
          >
            <HomeIcon className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-[15px] font-bold tracking-[-0.02em] text-[#1C1F24]">
              {t.meta.brandName}
            </span>
            <span className="mt-1 hidden text-[11px] font-medium text-[#6B727C] sm:block">
              {t.meta.tagline}
            </span>
          </span>
        </Link>

        {/* Center: Clean single-line editorial navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden h-full items-center gap-1 lg:flex"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative inline-flex h-full shrink-0 items-center whitespace-nowrap px-2.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F2744] xl:px-3 ${
                  isActive
                    ? 'font-semibold text-[#0F2744]'
                    : 'font-medium text-[#4E545E] hover:text-[#1C1F24]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-2.5 bottom-0 h-[2px] bg-[#0F2744] transition-transform duration-200 xl:inset-x-3 ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right: Search + Single Language Switcher + Mobile Menu */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            data-testid="navbar-search-btn"
            aria-label={t.nav.searchOpen}
            title={`${t.search.buttonLabel} (Ctrl+K)`}
            className="swiss-tap inline-flex h-9 min-w-[36px] items-center justify-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#FAF9F6] px-2.5 text-[#3C4149] transition-colors hover:border-[#D1CCC2] hover:bg-[#F3F1EC] hover:text-[#0F2744] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744]"
          >
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden text-xs font-medium xl:inline">{t.search.buttonLabel}</span>
          </button>

          <LanguageSelector />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? t.nav.menuClose : t.nav.menuOpen}
            className="swiss-tap inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] text-[#1C1F24] hover:bg-[#F3F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="animate-menu-in border-t border-[#E5E2DC] bg-[#FFFFFF] px-4 py-3 shadow-sm lg:hidden"
        >
          <div className="space-y-0.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `swiss-tap flex min-h-[44px] items-center justify-between rounded-lg px-3.5 py-2.5 text-sm transition-colors ${
                    isActive
                      ? 'bg-[#EEF2F6] font-semibold text-[#0F2744]'
                      : 'font-medium text-[#3C4149] hover:bg-[#F5F3EE] hover:text-[#1C1F24]'
                  }`
                }
              >
                <span>{item.label}</span>
                <span aria-hidden="true" className="text-xs text-[#6B727C]">
                  →
                </span>
              </NavLink>
            ))}
          </div>
          <p className="mt-3 border-t border-[#E5E2DC] px-3.5 pt-2.5 text-xs text-[#6B727C]">
            {t.meta.tagline}
          </p>
        </nav>
      )}
    </header>
  );
}
