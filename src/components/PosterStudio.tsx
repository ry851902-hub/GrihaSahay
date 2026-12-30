import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import QRCode from 'qrcode';
import { useLanguage } from '../contexts/LanguageContext';

interface PosterStudioProps {
  targetUrl: string;
  isValidUrl: boolean;
}

const POSTER_WIDTH = 1200;
const POSTER_HEIGHT = 1600;
const FONT_DISPLAY = "'Manrope', 'Noto Sans Devanagari', 'Noto Sans Kannada', sans-serif";
const FONT_BODY = "'Inter', 'Noto Sans Devanagari', 'Noto Sans Kannada', sans-serif";
const FONT_MONO = "'IBM Plex Mono', monospace";

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const lines = wrapTextLines(ctx, text, maxWidth).slice(0, maxLines);
  lines.forEach((line, index) => {
    ctx.fillText(line, x, startY + index * lineHeight);
  });
  return startY + lines.length * lineHeight;
}

export function PosterStudio({ targetUrl, isValidUrl }: PosterStudioProps) {
  const { language, t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendering, setRendering] = useState(false);

  const renderPoster = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setRendering(true);

    try {
      if (typeof document !== 'undefined' && 'fonts' in document) {
        await document.fonts.ready;
      }

      const margin = 64;
      const contentW = POSTER_WIDTH - margin * 2;
      const isIndic = language === 'hi' || language === 'kn';

      // Gallery off-white canvas
      ctx.fillStyle = '#F7F7F5';
      ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

      // Subtle architectural outer hairline frame
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, POSTER_WIDTH - 4, POSTER_HEIGHT - 4);

      // Top metadata rule band
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(4, 4, POSTER_WIDTH - 8, 68);
      ctx.fillStyle = '#D4D4D8';
      ctx.fillRect(4, 72, POSTER_WIDTH - 8, 2);

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#09090B';
      ctx.font = `600 19px ${FONT_MONO}`;
      ctx.fillText('BLR · CIVIC AWARENESS EDITION', margin, 38);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0B1E36';
      ctx.fillText(`LANG / ${language.toUpperCase()}`, POSTER_WIDTH - margin, 38);

      // Deep Navy architectural masthead
      ctx.fillStyle = '#0F2744';
      ctx.fillRect(4, 74, POSTER_WIDTH - 8, 336);

      // Clean geometric emblem inside masthead
      ctx.fillStyle = '#1B6B50';
      ctx.fillRect(margin, 118, 44, 44);
      ctx.fillStyle = '#FAF9F6';
      ctx.fillRect(margin + 12, 130, 20, 20);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(margin + 28, 146, 16, 16);

      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#DCE5EE';
      ctx.font = `600 ${isIndic ? 22 : 20}px ${FONT_BODY}`;
      ctx.fillText(t.poster.canvasHeaderBadge, margin + 62, 128);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 68px ${FONT_DISPLAY}`;
      ctx.fillText(t.meta.brandName, margin, 174);

      ctx.fillStyle = '#C5D0DC';
      ctx.font = `600 ${isIndic ? 24 : 24}px ${FONT_BODY}`;
      ctx.fillText(t.meta.tagline, margin, 250);

      // Headline & subheadline
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${isIndic ? 32 : 34}px ${FONT_DISPLAY}`;
      const afterHeadlineY = drawWrappedText(
        ctx,
        t.poster.canvasHeadline,
        margin,
        294,
        contentW,
        isIndic ? 44 : 42,
        1
      );

      ctx.fillStyle = '#DCE5EE';
      ctx.font = `400 ${isIndic ? 21 : 22}px ${FONT_BODY}`;
      drawWrappedText(
        ctx,
        t.poster.canvasSubheadline,
        margin,
        Math.min(afterHeadlineY + 8, 356),
        contentW,
        isIndic ? 30 : 28,
        1
      );

      // Hairline divider below masthead
      ctx.fillStyle = '#09090B';
      ctx.fillRect(4, 410, POSTER_WIDTH - 8, 3);

      // Steps Section Header
      const stepsTop = 446;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0B1E36';
      ctx.font = `600 22px ${FONT_DISPLAY}`;
      ctx.fillText(t.poster.canvasStepsTitle, margin, stepsTop);

      // Structured 3-row Swiss grid for steps with oversized monospace indices
      const gridY = stepsTop + 46;
      const rowH = isIndic ? 94 : 84;
      const gridH = rowH * 3;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(margin, gridY, contentW, gridH);
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.strokeRect(margin, gridY, contentW, gridH);

      const rawSteps = [
        t.poster.canvasStep1,
        t.poster.canvasStep2,
        t.poster.canvasStep3,
      ];

      rawSteps.forEach((stepText, idx) => {
        const y = gridY + idx * rowH;
        if (idx > 0) {
          ctx.fillStyle = '#D4D4D8';
          ctx.fillRect(margin, y, contentW, 2);
        }

        // Index column divider
        ctx.fillStyle = '#D4D4D8';
        ctx.fillRect(margin + 108, y, 2, rowH);

        // Monospace step index (01 / 02 / 03)
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0B1E36';
        ctx.font = `600 32px ${FONT_BODY}`;
        ctx.fillText(`0${idx + 1}`, margin + 54, y + rowH / 2);

        // Strip any leading "1. " or "1) " from translated step copy to avoid double numbering
        const cleanStep = stepText.replace(/^[0-9१२३೧೨೩]+[.):]\s*/, '');
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#09090B';
        ctx.font = `500 ${isIndic ? 24 : 25}px ${FONT_BODY}`;
        const lines = wrapTextLines(ctx, cleanStep, contentW - 150).slice(0, 2);
        const lh = isIndic ? 32 : 31;
        const blockH = lines.length * lh;
        const textStartY = y + (rowH - blockH) / 2;
        lines.forEach((line, lIdx) => {
          ctx.fillText(line, margin + 136, textStartY + lIdx * lh);
        });
      });

      // QR Specimen Zone
      const qrZoneTop = gridY + gridH + 40;
      const qrZoneH = 510;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(margin, qrZoneTop, contentW, qrZoneH);
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.strokeRect(margin, qrZoneTop, contentW, qrZoneH);

      // Vertical split inside specimen zone: QR Left / Caption Right
      const qrBoxSize = 410;
      const qrX = margin + 48;
      const qrY = qrZoneTop + (qrZoneH - qrBoxSize) / 2;

      const safeQrTarget = isValidUrl && targetUrl ? targetUrl : window.location.origin;
      const qrDataUrl = await QRCode.toDataURL(safeQrTarget, {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 440,
        color: {
          dark: '#09090B',
          light: '#FFFFFF',
        },
      });

      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error('QR image failed to load'));
        qrImg.src = qrDataUrl;
      });

      ctx.strokeStyle = '#D4D4D8';
      ctx.lineWidth = 2;
      ctx.strokeRect(qrX - 12, qrY - 12, qrBoxSize + 24, qrBoxSize + 24);
      ctx.drawImage(qrImg, qrX, qrY, qrBoxSize, qrBoxSize);

      // Right column caption inside QR specimen zone
      const capX = qrX + qrBoxSize + 56;
      const capW = margin + contentW - capX - 40;

      ctx.fillStyle = '#D4D4D8';
      ctx.fillRect(capX - 28, qrZoneTop, 2, qrZoneH);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#52525B';
      ctx.font = `600 18px ${FONT_MONO}`;
      ctx.fillText('QR · DIRECT ACCESS', capX, qrZoneTop + 76);

      ctx.fillStyle = '#09090B';
      ctx.font = `700 ${isIndic ? 30 : 32}px ${FONT_DISPLAY}`;
      const afterScanY = drawWrappedText(
        ctx,
        t.poster.canvasScanLabel,
        capX,
        qrZoneTop + 122,
        capW,
        isIndic ? 44 : 42,
        3
      );

      // URL divider
      ctx.fillStyle = '#0B1E36';
      ctx.fillRect(capX, Math.max(afterScanY + 24, qrZoneTop + 260), 56, 4);

      ctx.fillStyle = '#52525B';
      ctx.font = `600 16px ${FONT_MONO}`;
      ctx.fillText('WEB ADDRESS', capX, Math.max(afterScanY + 52, qrZoneTop + 288));

      ctx.fillStyle = '#0B1E36';
      ctx.font = `500 20px ${FONT_MONO}`;
      const displayUrl = safeQrTarget.length > 34 ? `${safeQrTarget.slice(0, 34)}…` : safeQrTarget;
      drawWrappedText(
        ctx,
        displayUrl,
        capX,
        Math.max(afterScanY + 84, qrZoneTop + 320),
        capW,
        28,
        3
      );

      // Disclaimer Footer Strip (calm amber hairline bar)
      const discY = 1368;
      const discH = 128;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(margin, discY, contentW, discH);
      ctx.strokeStyle = '#D4D4D8';
      ctx.lineWidth = 2;
      ctx.strokeRect(margin, discY, contentW, discH);
      ctx.fillStyle = '#8C5A16';
      ctx.fillRect(margin, discY, contentW, 4);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#27272A';
      ctx.font = `500 ${isIndic ? 20 : 21}px ${FONT_BODY}`;
      const afterDisc1 = drawWrappedText(
        ctx,
        t.poster.canvasDisclaimerLine1,
        margin + 32,
        discY + 20,
        contentW - 56,
        isIndic ? 28 : 27,
        2
      );

      ctx.fillStyle = '#09090B';
      ctx.font = `600 ${isIndic ? 20 : 21}px ${FONT_BODY}`;
      ctx.fillText(
        t.poster.canvasDisclaimerLine2,
        margin + 32,
        Math.min(afterDisc1 + 8, discY + 84)
      );

      // Bottom Academic Rule & Credit
      ctx.fillStyle = '#D4D4D8';
      ctx.fillRect(4, 1524, POSTER_WIDTH - 8, 2);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#52525B';
      ctx.font = `500 ${isIndic ? 19 : 19}px ${FONT_BODY}`;
      ctx.fillText(t.poster.canvasCredit, POSTER_WIDTH / 2, 1560);
    } finally {
      setRendering(false);
    }
  }, [language, targetUrl, isValidUrl, t]);

  useEffect(() => {
    void renderPoster();
  }, [renderPoster, language]);

  const handleDownloadPoster = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `tax-sahay-poster-${language}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintPoster = () => {
    window.print();
  };

  return (
    <div className="civic-card rounded-xl p-6 sm:p-10">
      <div className="text-center">
        <p className="swiss-eyebrow text-[#0F2744]">1200 × 1600 PX · Print Ready</p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1C1F24]">
          {t.poster.posterCardTitle}
        </h2>
        <p className="mt-1.5 text-sm text-[#4E545E]">{t.poster.posterCardSubtitle}</p>
        <p className="mt-1 font-mono text-xs text-[#0F2744]">{t.poster.posterLangHint}</p>
      </div>

      <div className="mt-8 flex justify-center">
        <div
          id="printable-poster"
          className="w-full max-w-[480px] overflow-hidden rounded-xl border border-[#D1CCC2] bg-white shadow-xl shadow-[#1C1F24]/10"
        >
          <canvas
            ref={canvasRef}
            width={POSTER_WIDTH}
            height={POSTER_HEIGHT}
            data-testid="poster-canvas"
            aria-label={t.poster.posterCardTitle}
            className="block h-auto w-full"
          />
        </div>
      </div>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={handleDownloadPoster}
          disabled={rendering || !isValidUrl}
          className="swiss-btn-primary inline-flex min-h-[46px] w-full items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2 sm:w-auto"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.poster.downloadPoster}</span>
        </button>

        <button
          type="button"
          onClick={handlePrintPoster}
          disabled={rendering || !isValidUrl}
          className="swiss-btn-secondary inline-flex min-h-[46px] w-full items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2 sm:w-auto"
        >
          <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.poster.printPoster}</span>
        </button>
      </div>
    </div>
  );
}
