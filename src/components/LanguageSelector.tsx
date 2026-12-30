import { useLanguage } from '../contexts/LanguageContext';
import { LANGUAGE_META } from '../translations/types';
import type { SupportedLanguage } from '../types/models';

const LANGUAGES: readonly SupportedLanguage[] = ['en', 'hi', 'kn'];

export function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t.nav.languageLabel}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-xl border border-[#E5E2DC] bg-[#F1EFEA] p-1"
    >
      {LANGUAGES.map((code) => {
        const isActive = language === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLanguage(code)}
            aria-pressed={isActive}
            lang={code}
            className={`swiss-tap min-h-[32px] shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] sm:px-3 ${
              isActive
                ? 'bg-[#FFFFFF] text-[#1C1F24] shadow-sm'
                : 'text-[#6B727C] hover:text-[#1C1F24]'
            }`}
          >
            {LANGUAGE_META[code].short}
          </button>
        );
      })}
    </div>
  );
}
