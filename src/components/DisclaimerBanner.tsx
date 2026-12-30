import { AlertCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { isFirebaseConfigured } from '../firebase/firebase';

export function DisclaimerBanner() {
  const { t } = useLanguage();

  if (isFirebaseConfigured) {
    return null;
  }

  return (
    <div
      role="alert"
      className="rounded-xl border border-[#E6C3C0] bg-[#FBF2F1] px-4 py-3 text-sm text-[#641F1A] sm:px-5"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8E2F28]" aria-hidden="true" />
        <p className="leading-relaxed">
          <span className="font-semibold">{t.disclaimer.firebaseUnconfiguredTitle}:</span>{' '}
          {t.disclaimer.firebaseUnconfiguredText}
        </p>
      </div>
    </div>
  );
}
