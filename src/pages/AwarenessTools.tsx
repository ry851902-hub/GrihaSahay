import { useMemo, useState } from 'react';
import { AlertTriangle, Image as ImageIcon, QrCode, RotateCcw } from 'lucide-react';
import { PosterStudio } from '../components/PosterStudio';
import { QRGenerator } from '../components/QRGenerator';
import { useLanguage } from '../contexts/LanguageContext';
import { isLocalOrPreviewHost, validateQrUrl } from '../utils/urlValidation';

export function AwarenessTools() {
  const { t } = useLanguage();
  const defaultOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const [urlInput, setUrlInput] = useState(defaultOrigin);
  const [activeTab, setActiveTab] = useState<'qr' | 'poster'>('qr');

  const urlState = useMemo(() => validateQrUrl(urlInput), [urlInput]);
  const isLocalPreview = useMemo(
    () => urlState.valid && isLocalOrPreviewHost(urlState.normalized),
    [urlState]
  );

  return (
    <div className="mx-auto max-w-4xl space-y-7 px-4 py-6 sm:px-6 sm:py-10">
      <header className="space-y-2 pb-1">
        <p className="swiss-eyebrow text-[#0F2744]">QR · 1200 × 1600 Poster</p>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1C1F24] sm:text-[2rem]">
          {t.poster.pageTitle}
        </h1>
        <p className="max-w-[60ch] text-sm leading-[1.68] text-[#4E545E] sm:text-[15px]">{t.poster.pageSubtitle}</p>
      </header>

      {/* URL Configuration Panel */}
      <section className="civic-card space-y-4 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <label htmlFor="qr-url-input" className="swiss-eyebrow text-[#1C1F24]">
            {t.poster.urlLabel}
          </label>
          <button
            type="button"
            onClick={() => setUrlInput(defaultOrigin)}
            className="swiss-tap inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-xl border border-[#E5E2DC] bg-[#F5F3EE] px-3 py-1.5 text-xs font-semibold text-[#3C4149] hover:border-[#D1CCC2] hover:bg-white hover:text-[#1C1F24] sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.poster.resetUrl}</span>
          </button>
        </div>

        <input
          id="qr-url-input"
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder={t.poster.urlPlaceholder}
          aria-invalid={!urlState.valid}
          className={`swiss-input min-h-[48px] w-full px-4 py-2.5 font-mono text-sm text-[#1C1F24] ${
            urlState.valid ? '' : 'border-[#A63A32] bg-[#FBF2F1]'
          }`}
        />

        {urlState.valid ? (
          <p className="text-xs leading-relaxed text-[#6B727C]">{t.poster.urlHelp}</p>
        ) : (
          <p role="alert" className="text-xs font-medium text-[#8E2F28]">
            {t.poster.urlInvalid}
          </p>
        )}

        {isLocalPreview && (
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-lg border border-[#E5D2AF] bg-[#FAF4E8] p-3.5 text-sm text-[#5C3A0E]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#8C5A16]" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-[#714710]">
                {t.poster.localPreviewWarningTitle}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5C3A0E]/90 sm:text-sm">
                {t.poster.localPreviewWarningText}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Segmented Tabs */}
      <div
        role="tablist"
        aria-label={t.poster.pageTitle}
        className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E5E2DC] bg-[#F3F1EC] p-1"
      >
        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'qr'}
          onClick={() => setActiveTab('qr')}
          className={`swiss-tap inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
            activeTab === 'qr'
              ? 'bg-white text-[#1C1F24] shadow-sm'
              : 'text-[#6B727C] hover:text-[#1C1F24]'
          }`}
        >
          <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.poster.tabQr}</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'poster'}
          onClick={() => setActiveTab('poster')}
          className={`swiss-tap inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
            activeTab === 'poster'
              ? 'bg-white text-[#1C1F24] shadow-sm'
              : 'text-[#6B727C] hover:text-[#1C1F24]'
          }`}
        >
          <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.poster.tabPoster}</span>
        </button>
      </div>

      {activeTab === 'qr' ? (
        <QRGenerator targetUrl={urlState.normalized} isValidUrl={urlState.valid} />
      ) : (
        <PosterStudio targetUrl={urlState.normalized} isValidUrl={urlState.valid} />
      )}
    </div>
  );
}
