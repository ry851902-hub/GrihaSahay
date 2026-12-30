import { useEffect, useRef } from 'react';
import { ExternalLink, ShieldCheck, X } from 'lucide-react';
import { OFFICIAL_BBMP_PORTAL_URL } from '../config/surveyConfig';
import { useLanguage } from '../contexts/LanguageContext';

interface ExternalPortalModalProps {
  open: boolean;
  onClose: () => void;
}

export function ExternalPortalModal({ open, onClose }: ExternalPortalModalProps) {
  const { t } = useLanguage();
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    cancelBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1F24]/55 p-4 "
      role="dialog"
      aria-modal="true"
      aria-labelledby="external-portal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="animate-modal-in w-full max-w-lg overflow-hidden rounded-xl border border-[#D1CCC2] bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#F1EFEA] px-6 py-5">
          <div className="space-y-1.5">
            <p className="swiss-eyebrow text-[#1B6B50]">{t.modal.badge}</p>
            <h2
              id="external-portal-modal-title"
              className="font-display text-xl font-bold leading-snug tracking-tight text-[#1C1F24] sm:text-2xl"
            >
              {t.modal.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.modal.closeAria}
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-[#E5E2DC] bg-[#FAF9F6] text-[#4E545E] transition-colors hover:border-[#D1CCC2] hover:bg-[#F3F1EC] hover:text-[#1C1F24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-5">
          <p className="text-sm leading-relaxed text-[#3C4149] sm:text-base">
            {t.modal.description}
          </p>

          <div className="mt-5 rounded-lg border border-[#C2DDD3] bg-[#EDF6F2] px-4 py-3.5">
            <p className="swiss-eyebrow text-[#155740]">{t.modal.urlLabel}</p>
            <p className="mt-1 break-all font-mono text-sm font-medium text-[#0F2744]">
              {OFFICIAL_BBMP_PORTAL_URL}
            </p>
          </div>

          <div className="mt-4 flex items-start gap-2.5 text-sm text-[#4E545E]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B6B50]" aria-hidden="true" />
            <p className="leading-relaxed">{t.modal.safetyNote}</p>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-[#F1EFEA] bg-[#F5F3EE] px-6 py-4 sm:flex-row sm:justify-end">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onClose}
            className="swiss-btn-secondary inline-flex min-h-[44px] items-center justify-center px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744]"
          >
            {t.modal.cancel}
          </button>
          <a
            href={OFFICIAL_BBMP_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="civic-btn-emerald inline-flex min-h-[44px] items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B50] focus-visible:ring-offset-2"
          >
            <span>{t.modal.proceed}</span>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
