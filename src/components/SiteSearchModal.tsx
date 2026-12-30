import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { fetchVerifiedAnnouncements } from '../services/announcementsService';
import type { OfficialAnnouncementRecord } from '../types/models';
import { searchSiteContent, type SearchResultType } from '../utils/siteSearch';

interface SiteSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const BADGE_TONE: Record<SearchResultType, string> = {
  announcement: 'text-[#1B6B50]',
  guide: 'text-[#0F2744]',
  faq: 'text-[#4E545E]',
  myth: 'text-[#8C5A16]',
  page: 'text-[#4E545E]',
};

export function SiteSearchModal({ open, onClose }: SiteSearchModalProps) {
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [announcements, setAnnouncements] = useState<OfficialAnnouncementRecord[]>([]);
  const [loadedAnnouncements, setLoadedAnnouncements] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    if (!loadedAnnouncements) {
      void fetchVerifiedAnnouncements().then((res) => {
        setAnnouncements(res.announcements);
        setLoadedAnnouncements(true);
      });
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, loadedAnnouncements, onClose]);

  const results = useMemo(
    () => searchSiteContent(query, language, t, announcements),
    [query, language, t, announcements]
  );

  if (!open) return null;

  const handleSelect = (to: string) => {
    onClose();
    setQuery('');
    const [pathPart, hashPart] = to.split('#');
    navigate(pathPart || '/');
    if (hashPart) {
      window.setTimeout(() => {
        const el = document.getElementById(hashPart);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#1C1F24]/45 p-4 pt-16  sm:pt-24"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="site-search-title"
        data-testid="site-search-modal"
        className="animate-modal-in flex max-h-[78vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#D1CCC2] bg-[#FFFFFF] shadow-[0_24px_48px_-20px_rgba(15,39,68,0.28)]"
      >
        <div className="flex items-center gap-3 border-b border-[#E5E2DC] px-4 py-3.5 sm:px-5">
          <Search className="h-5 w-5 shrink-0 text-[#6B727C]" aria-hidden="true" />
          <label htmlFor="site-search-input" id="site-search-title" className="sr-only">
            {t.search.dialogTitle}
          </label>
          <input
            ref={inputRef}
            id="site-search-input"
            data-testid="site-search-input"
            type="text"
            role="searchbox"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search.placeholder}
            className="w-full bg-transparent text-sm text-[#1C1F24] placeholder:text-[#8A857C] focus:outline-none sm:text-[15px]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.search.closeAria}
            className="swiss-tap inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E2DC] text-[#4E545E] hover:bg-[#F5F3EE] hover:text-[#1C1F24]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-4">
          {!query.trim() && (
            <p className="px-2 pb-2 text-xs text-[#6B727C]">{t.search.emptyHint}</p>
          )}

          {results.length === 0 ? (
            <div className="rounded-xl border border-[#E5E2DC] bg-[#F5F3EE] px-4 py-8 text-center text-sm text-[#6B727C]">
              {t.search.noResults}
            </div>
          ) : (
            <ul role="list" className="space-y-1">
              {results.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    data-testid="site-search-result"
                    onClick={() => handleSelect(item.to)}
                    className="group flex w-full items-start justify-between gap-4 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[#F3F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F2744]"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <span className={`block text-[11px] font-semibold ${BADGE_TONE[item.type]}`}>
                        {t.search.categories[item.type]}
                      </span>
                      <span className="block font-display text-sm font-semibold leading-snug text-[#1C1F24]">
                        {item.title}
                      </span>
                      <p className="line-clamp-2 pt-0.5 text-xs leading-relaxed text-[#6B727C] sm:text-[13px]">
                        {item.snippet}
                      </p>
                    </div>
                    {item.externalUrl ? (
                      <ArrowUpRight
                        className="mt-1 h-4 w-4 shrink-0 text-[#8A857C] transition-colors group-hover:text-[#0F2744]"
                        aria-hidden="true"
                      />
                    ) : (
                      <ArrowRight
                        className="mt-1 h-4 w-4 shrink-0 text-[#8A857C] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F2744]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#E5E2DC] bg-[#F5F3EE] px-4 py-2.5 text-[11px] text-[#6B727C] sm:px-5">
          <span>{t.meta.brandName}</span>
          <span className="font-mono">{t.search.shortcutHint}</span>
        </div>
      </div>
    </div>
  );
}
