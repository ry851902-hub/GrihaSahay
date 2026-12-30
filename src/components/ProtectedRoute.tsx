import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isAuthorizedAdmin, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4">
        <div className="flex items-center gap-3 border border-[#D4D4D8] bg-white px-6 py-4">
          <Loader2 className="h-5 w-5 animate-spin text-[#0B1E36]" aria-hidden="true" />
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#09090B]">
            Verifying owner access…
          </p>
        </div>
      </div>
    );
  }

  if (!user || !isAuthorizedAdmin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
