import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { auth, db, firebaseConfigError, isFirebaseConfigured } from '../firebase/firebase';

export const ADMIN_ACCESS_DENIED_MESSAGE =
  'Access denied. Administrator access is restricted strictly to the authorized project owner account (verified email required).';

export function translateAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please verify your administrator credentials.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful sign-in attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication server. Please check your connection.';
    case 'auth/user-disabled':
      return 'This administrator account has been disabled.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Unable to sign in right now. Please try again.';
  }
}

/**
 * Verifies with Firestore Security Rules that the currently signed-in account
 * is authorized as the single project owner admin. Never hardcodes the admin
 * email in client-side source code.
 */
export async function verifyAdminAccess(): Promise<boolean> {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) {
    return false;
  }
  try {
    const probeQuery = query(collection(db, 'before_surveys'), limit(1));
    await getDocs(probeQuery);
    return true;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (code === 'permission-denied' || msg.includes('permission-denied') || msg.includes('insufficient permissions')) {
      return false;
    }
    // Re-throw genuine network/quota errors so they aren't mislabeled as access denial
    throw error;
  }
}

export async function signInAdmin(email: string, password: string): Promise<User> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      firebaseConfigError ||
        'Firebase Authentication is not configured. Please connect Firebase first.'
    );
  }
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    throw new Error('Please enter both your email address and password.');
  }
  const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const authorized = await verifyAdminAccess();
  if (!authorized) {
    await signOut(auth);
    throw new Error(ADMIN_ACCESS_DENIED_MESSAGE);
  }
  return credential.user;
}

export async function signOutAdmin(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeToAuthChanges(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
