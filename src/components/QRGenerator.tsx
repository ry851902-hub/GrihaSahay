import { useEffect, useState } from 'react';
import { Download, QrCode } from 'lucide-react';
import QRCode from 'qrcode';
import { useLanguage } from '../contexts/LanguageContext';

interface QRGeneratorProps {
  targetUrl: string;
  isValidUrl: boolean;
}

export function QRGenerator({ targetUrl, isValidUrl }: QRGeneratorProps) {
  const { t } = useLanguage();
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!isValidUrl || !targetUrl) {
      setPreviewDataUrl('');
      setError(null);
      return;
    }

    setGenerating(true);
    setError(null);

    QRCode.toDataURL(targetUrl, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 512,
      color: {
        dark: '#09090B',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) {
          setPreviewDataUrl(url);
        }
      })
      .catch(() => {
        if (active) {
          setError(t.poster.urlInvalid);
          setPreviewDataUrl('');
        }
      })
      .finally(() => {
        if (active) {
          setGenerating(false);
        }
      });

    return () => {
      active = false;
    };
  }, [targetUrl, isValidUrl, t.poster.urlInvalid]);

  const handleDownloadHighRes = async () => {
    if (!isValidUrl || !targetUrl) return;
    try {
      const highResDataUrl = await QRCode.toDataURL(targetUrl, {
        errorCorrectionLevel: 'H',
        margin: 3,
        width: 1024,
        color: {
          dark: '#09090B',
          light: '#FFFFFF',
        },
      });
      const link = document.createElement('a');
      link.href = highResDataUrl;
      link.download = 'tax-sahay-qr-1024.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      setError(t.poster.urlInvalid);
    }
  };

  return (
    <div className="civic-card rounded-xl p-6 sm:p-10">
      <div className="flex flex-col items-center text-center">
        <p className="swiss-eyebrow text-[#0F2744]">1024 × 1024 PNG · EC-H</p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1C1F24]">
          {t.poster.qrCardTitle}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4E545E]">
          {t.poster.qrCardSubtitle}
        </p>

        <div className="mt-8 flex h-64 w-64 items-center justify-center rounded-xl border border-[#D1CCC2] bg-white p-4 shadow-md shadow-[#1C1F24]/6 sm:h-72 sm:w-72">
          {isValidUrl && previewDataUrl ? (
            <img
              src={previewDataUrl}
              alt={`TAX SAHAY QR code linking to ${targetUrl}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-[#6B727C]">
              <QrCode className="h-12 w-12" aria-hidden="true" />
              <span className="font-mono text-xs font-medium">
                {generating ? t.common.loading : t.poster.urlInvalid}
              </span>
            </div>
          )}
        </div>

        {isValidUrl && (
          <p className="mt-5 max-w-md break-all rounded-xl border border-[#C5D0DC] bg-[#EEF2F6]/70 px-4 py-2 font-mono text-xs font-medium text-[#0F2744]">
            {targetUrl}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-[#8E2F28]">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleDownloadHighRes}
          disabled={!isValidUrl || !previewDataUrl}
          className="swiss-btn-primary mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.poster.downloadQr}</span>
        </button>
      </div>
    </div>
  );
}
