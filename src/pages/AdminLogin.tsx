import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { translateAuthError } from '../services/authService';

export function AdminLogin() {
  const { user, isAuthorizedAdmin, authReady, isConfigured, signIn } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && user && isAuthorizedAdmin) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [authReady, user, isAuthorizedAdmin, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter both your administrator email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(cleanEmail, password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="civic-card animate-fade-up overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#FAF9F6] px-6 py-4">
          <span className="text-xs font-semibold text-[#4E545E]">Restricted Admin Access</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E2DC] bg-white text-[#0F2744]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div className="space-y-3">
            <div className="leading-tight">
              <p className="font-display text-sm font-bold tracking-[-0.01em] text-[#0F2744]">
                {t.meta.brandName}
              </p>
              <p className="text-xs font-medium text-[#6B727C]">{t.meta.tagline}</p>
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#1C1F24]">
                {t.admin.loginTitle}
              </h1>
              <p className="text-sm leading-relaxed text-[#4E545E]">{t.admin.loginSubtitle}</p>
            </div>
          </div>

          {!isConfigured && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-[#E5D2AF] bg-[#FAF4E8] p-3.5 text-sm text-[#5C3A0E]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8C5A16]" aria-hidden="true" />
              <p className="leading-relaxed">{t.disclaimer.firebaseUnconfiguredText}</p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-[#E6C3C0] bg-[#FBF2F1] p-3.5 text-sm font-medium text-[#7A2721]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8E2F28]" aria-hidden="true" />
              <p className="leading-relaxed">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="swiss-eyebrow block text-[#1C1F24]">
                {t.admin.emailLabel}
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="swiss-input min-h-[48px] w-full px-4 py-2.5 text-sm text-[#1C1F24] placeholder:text-[#8A857C]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="swiss-eyebrow block text-[#1C1F24]">
                {t.admin.passwordLabel}
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="swiss-input min-h-[48px] w-full py-2.5 pl-4 pr-12 text-sm text-[#1C1F24]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t.admin.hidePassword : t.admin.showPassword}
                  className="absolute right-1.5 top-1/2 inline-flex min-h-[38px] min-w-[38px] -translate-y-1/2 items-center justify-center rounded-xl text-[#6B727C] hover:bg-[#F1EFEA] hover:text-[#1C1F24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="swiss-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-5 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                  <span>{t.admin.signingIn}</span>
                </>
              ) : (
                <span>{t.admin.signInButton}</span>
              )}
            </button>
          </form>

          <p className="border-t border-[#F1EFEA] pt-4 text-xs leading-relaxed text-[#6B727C]">
            {t.admin.noRegistrationNote}
          </p>

          <div className="pt-1">
            <Link
              to="/"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#0F2744] hover:underline hover:underline-offset-4"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.admin.backToPublic}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
