import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import {
  signInAdmin,
  signOutAdmin,
  subscribeToAuthChanges,
  verifyAdminAccess,
} from '../services/authService';
import { isFirebaseConfigured } from '../firebase/firebase';

interface AuthContextValue {
  user: User | null;
  isAuthorizedAdmin: boolean;
  authReady: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(!isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setUser(null);
      setIsAuthorizedAdmin(false);
      setAuthReady(true);
      return;
    }

    let cancelled = false;
    const unsubscribe = subscribeToAuthChanges((nextUser) => {
      if (!nextUser) {
        if (!cancelled) {
          setUser(null);
          setIsAuthorizedAdmin(false);
          setAuthReady(true);
        }
        return;
      }

      setAuthReady(false);
      void (async () => {
        try {
          const allowed = await verifyAdminAccess();
          if (cancelled) return;
          if (!allowed) {
            await signOutAdmin();
            setUser(null);
            setIsAuthorizedAdmin(false);
          } else {
            setUser(nextUser);
            setIsAuthorizedAdmin(true);
          }
        } catch {
          if (cancelled) return;
          // If Firestore is temporarily offline, keep session state safe without granting unverified bypass
          setUser(null);
          setIsAuthorizedAdmin(false);
        } finally {
          if (!cancelled) {
            setAuthReady(true);
          }
        }
      })();
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthorizedAdmin,
      authReady,
      isConfigured: isFirebaseConfigured,
      signIn: async (email: string, password: string) => {
        const signedInUser = await signInAdmin(email, password);
        setUser(signedInUser);
        setIsAuthorizedAdmin(true);
        setAuthReady(true);
        return signedInUser;
      },
      signOut: async () => {
        await signOutAdmin();
        setUser(null);
        setIsAuthorizedAdmin(false);
      },
    }),
    [user, isAuthorizedAdmin, authReady]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
