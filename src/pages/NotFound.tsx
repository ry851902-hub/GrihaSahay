import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

export function NotFound() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 py-16">
      <div className="civic-card w-full rounded-xl p-8 sm:p-12">
        <p className="font-sans text-5xl font-semibold leading-none tracking-[-0.03em] text-[#0F2744] tabular-nums sm:text-6xl">
          {t.notFound.code}
        </p>
        <div className="mt-6 space-y-2 border-t border-[#F1EFEA] pt-6">
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24]">
            {t.notFound.title}
          </h1>
          <p className="text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]">{t.notFound.description}</p>
        </div>
        <Link
          to="/"
          className="swiss-btn-primary mt-8 inline-flex min-h-[48px] items-center justify-center gap-2 px-6 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.notFound.button}</span>
        </Link>
      </div>
    </div>
  );
}
