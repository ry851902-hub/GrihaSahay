import { useState } from 'react';
import { FileText, MapPin, ShieldAlert } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function SampleReceiptInteractive() {
  const { t } = useLanguage();
  const fields = t.guide.sampleReceiptFields;
  const [selectedId, setSelectedId] = useState<string>(fields[0]?.id ?? 'pid');

  const activeField = fields.find((f) => f.id === selectedId) ?? fields[0];

  return (
    <div className="space-y-4 rounded-xl border border-[#E5E2DC] bg-[#F5F3EE] p-4 sm:p-6">
      {/* Header */}
      <div className="space-y-2 border-b border-[#E5E2DC] pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#714710]">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#8C5A16]" aria-hidden="true" />
          <span>{t.guide.sampleReceiptWatermark}</span>
        </div>
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-[#0F2744]" aria-hidden="true" />
          <h3 className="font-display text-lg font-semibold text-[#1C1F24]">
            {t.guide.sampleReceiptTitle}
          </h3>
        </div>
        <p className="text-sm leading-relaxed text-[#6B727C]">
          {t.guide.sampleReceiptSubtitle}
        </p>
      </div>

      <p className="flex items-center gap-1.5 text-xs font-medium text-[#0F2744]">
        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t.guide.sampleReceiptHint}</span>
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Interactive Wireframe Sample Receipt */}
        <div className="overflow-hidden rounded-xl border border-[#D1CCC2] bg-[#FFFFFF] shadow-sm lg:col-span-7">
          <div className="border-b border-[#E5E2DC] bg-[#F1EFEA]/80 px-4 py-3 text-center">
            <p className="font-display text-xs font-bold text-[#1C1F24]">
              {t.guide.sampleReceiptHeader}
            </p>
            <p className="mt-0.5 text-[11px] text-[#6B727C]">
              {t.guide.sampleReceiptSubheader}
            </p>
          </div>

          <div className="divide-y divide-dashed divide-[#E5E2DC]">
            {fields.map((field) => {
              const isSelected = field.id === activeField?.id;
              return (
                <button
                  key={field.id}
                  type="button"
                  onClick={() => setSelectedId(field.id)}
                  aria-pressed={isSelected}
                  data-testid={`receipt-pin-${field.id}`}
                  className={`swiss-tap group flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F2744] ${
                    isSelected
                      ? 'bg-[#EEF2F6] ring-1 ring-inset ring-[#0F2744]/40'
                      : 'bg-transparent hover:bg-[#F5F3EE]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="relative flex h-8 w-8 shrink-0 items-center justify-center">
                      <span
                        aria-hidden="true"
                        className={`absolute inset-0 rounded-full ${
                          isSelected
                            ? 'animate-pin-ring bg-[#0F2744]/35'
                            : 'animate-pin-ring bg-[#0F2744]/20'
                        }`}
                      />
                      <span
                        className={`relative flex h-8 w-8 items-center justify-center rounded-full border font-sans text-xs font-semibold tabular-nums transition-colors ${
                          isSelected
                            ? 'border-[#0F2744] bg-[#0F2744] text-white shadow-sm'
                            : 'border-[#C5D0DC] bg-white text-[#0F2744] group-hover:border-[#0F2744] group-hover:bg-[#0F2744] group-hover:text-white'
                        }`}
                      >
                        {field.pin}
                      </span>
                    </span>

                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold leading-tight sm:text-sm ${
                          isSelected ? 'text-[#0F2744]' : 'text-[#1C1F24]'
                        }`}
                      >
                        {field.label}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs font-medium text-[#4E545E] tabular-nums">
                        {field.sampleValue}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Explanation Panel */}
        {activeField && (
          <div
            key={activeField.id}
            aria-live="polite"
            data-testid="receipt-explanation-panel"
            className="animate-fade-up flex flex-col justify-between rounded-xl border border-[#C5D0DC] bg-[#FFFFFF] p-5 shadow-sm lg:col-span-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0F2744] font-sans text-xs font-semibold text-white tabular-nums">
                  {activeField.pin}
                </span>
                <span className="font-mono text-[11px] font-medium text-[#6B727C]">
                  {activeField.id.toUpperCase()}
                </span>
              </div>

              <h4 className="font-display text-lg font-semibold leading-snug text-[#1C1F24]">
                {activeField.label}
              </h4>

              <div className="rounded-xl border border-[#E5E2DC] bg-[#F5F3EE] px-3 py-2 font-mono text-xs font-semibold text-[#0F2744] tabular-nums sm:text-sm">
                {activeField.sampleValue}
              </div>

              <p className="text-sm leading-relaxed text-[#4E545E]">{activeField.explanation}</p>
            </div>

            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[#E5E2DC] pt-3">
              {fields.map((field) => {
                const isSelected = field.id === activeField.id;
                return (
                  <button
                    key={field.id}
                    type="button"
                    onClick={() => setSelectedId(field.id)}
                    aria-label={`${field.pin}: ${field.label}`}
                    className={`swiss-tap flex h-8 min-w-[34px] items-center justify-center rounded-lg border px-2 font-sans text-xs font-semibold tabular-nums transition-colors ${
                      isSelected
                        ? 'border-[#0F2744] bg-[#0F2744] text-white'
                        : 'border-[#E5E2DC] bg-white text-[#6B727C] hover:border-[#0F2744] hover:text-[#0F2744]'
                    }`}
                  >
                    {field.pin}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
