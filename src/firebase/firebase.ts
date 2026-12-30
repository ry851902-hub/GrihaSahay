import { initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getAuth, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import provisionedConfig from '../../firebase-applet-config.json';

interface ResolvedFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
  recaptchaSiteKey?: string;
}

function readEnv(key: string): string {
  const value = import.meta.env[key];
  return typeof value === 'string' ? value.trim() : '';
}

function resolveFirebaseConfig(): ResolvedFirebaseConfig | null {
  const envApiKey = readEnv('VITE_FIREBASE_API_KEY');
  const envProjectId = readEnv('VITE_FIREBASE_PROJECT_ID');
  const envAuthDomain = readEnv('VITE_FIREBASE_AUTH_DOMAIN');
  const envAppId = readEnv('VITE_FIREBASE_APP_ID');

  // Prefer AI Studio provisioned firebase-applet-config.json when populated
  if (
    provisionedConfig &&
    typeof provisionedConfig.apiKey === 'string' &&
    provisionedConfig.apiKey.length > 0 &&
    typeof provisionedConfig.projectId === 'string' &&
    provisionedConfig.projectId.length > 0
  ) {
    return {
      apiKey: provisionedConfig.apiKey,
      authDomain: provisionedConfig.authDomain,
      projectId: provisionedConfig.projectId,
      storageBucket: provisionedConfig.storageBucket,
      messagingSenderId: provisionedConfig.messagingSenderId,
      appId: provisionedConfig.appId,
      firestoreDatabaseId: provisionedConfig.firestoreDatabaseId || undefined,
      recaptchaSiteKey:
        readEnv('VITE_FIREBASE_RECAPTCHA_SITE_KEY') ||
        provisionedConfig.recaptchaSiteKey ||
        undefined,
    };
  }

  // Fallback to standard Vite environment variables
  if (envApiKey && envProjectId && envAuthDomain && envAppId) {
    return {
      apiKey: envApiKey,
      authDomain: envAuthDomain,
      projectId: envProjectId,
      storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET'),
      messagingSenderId: readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
      appId: envAppId,
      firestoreDatabaseId: readEnv('VITE_FIREBASE_DATABASE_ID') || undefined,
      recaptchaSiteKey: readEnv('VITE_FIREBASE_RECAPTCHA_SITE_KEY') || undefined,
    };
  }

  return null;
}

const resolvedConfig = resolveFirebaseConfig();

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let firebaseConfigError: string | null = null;

if (resolvedConfig) {
  try {
    app = initializeApp({
      apiKey: resolvedConfig.apiKey,
      authDomain: resolvedConfig.authDomain,
      projectId: resolvedConfig.projectId,
      storageBucket: resolvedConfig.storageBucket,
      messagingSenderId: resolvedConfig.messagingSenderId,
      appId: resolvedConfig.appId,
    });

    auth = getAuth(app);
    db = resolvedConfig.firestoreDatabaseId
      ? getFirestore(app, resolvedConfig.firestoreDatabaseId)
      : getFirestore(app);

    if (typeof window !== 'undefined' && resolvedConfig.recaptchaSiteKey) {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(resolvedConfig.recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    }
  } catch (err) {
    firebaseConfigError =
      err instanceof Error ? err.message : 'Unable to initialize Firebase services.';
    app = null;
    auth = null;
    db = null;
  }
} else {
  firebaseConfigError =
    'Firebase configuration is missing. Connect Firebase or set VITE_FIREBASE_* environment variables.';
}

export const isFirebaseConfigured = Boolean(app && auth && db);
export { app, auth, db, firebaseConfigError };

// One-time startup connectivity probe (never exposes public reads; handles permission-denied quietly)
async function testConnection(): Promise<void> {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (client is offline).');
    }
  }
}

if (typeof window !== 'undefined' && isFirebaseConfigured) {
  void testConnection();
}
