# TAX SAHAY — Deployment & Android APK Guide

**Project Title:** House Tax Collection Through Digital Media  
**Institution:** Acharya Institute of Technology — Dept. of Electronics and Communication Engineering (ECE)  
**Academic Year:** 2026–2027 · Community Project – Phase 1  
**Project Guide:** Dr. Jayalaxmi H

---

## Step 1: Firebase Console Setup (Spark Free Tier)

1. Open [Firebase Console](https://console.firebase.google.com) and select your provisioned project (`ungoogly-vehicle-cklwk` or your own project).
2. **Cloud Firestore:** Verify the database is created (if using AI Studio's provisioned config, the database ID is configured in `firebase-applet-config.json`).
3. **Authentication (Admin-Only Email/Password):**
   - Go to **Build → Authentication → Sign-in method**.
   - Enable **Email/Password** provider ONLY.
   - Disable Email Link (passwordless sign-in) and do NOT add any public registration flow in the app.
   - Go to **Users → Add user** and manually create your single Administrator email & strong password.
   - **Never** hardcode that email or password inside frontend source files.
4. **Deploy Security Rules:**
   ```bash
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes
   ```

> **Optional Defense-in-Depth:** Inside `firestore.rules`, `isAdmin()` checks `request.auth != null`. If you ever enable additional auth providers or non-admin accounts on the same Firebase project, create an `admins/{uid}` document for each approved administrator and uncomment the `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` check in `firestore.rules`.

---

## Step 2: Security Rules Verification Test

Before sharing the app publicly, confirm via Firebase Console → Firestore → Rules Playground:
1. **Unauthenticated `GET`** on `/before_surveys/testDoc` → MUST return **Denied**.
2. **Unauthenticated `LIST`** on `/after_surveys` or `/feedback` → MUST return **Denied**.
3. **Unauthenticated `CREATE`** on `/before_surveys/validDoc` with exact required schema and `submittedAt = request.time` → MUST return **Allowed**.
4. **Authenticated `UPDATE` or `DELETE`** on any survey/feedback document → MUST return **Denied**.

---

## Step 3: Live Web Deployment

### Option A — Google AI Studio Publish (Cloud Run)
Use the **Share / Publish** button inside Google AI Studio to deploy a public HTTPS URL.

### Option B — Firebase Hosting
```bash
npm install
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting,firestore:rules,firestore:indexes
```

### Option C — Vercel
1. Connect your Git repository in Vercel.
2. Add environment variables from `.env.example` (`VITE_FIREBASE_*`).
3. Set Build Command to `npm run build` and Output Directory to `dist`.
4. Ensure SPA fallback rewrite (`/* -> /index.html`) is enabled.

---

## Step 4: Update QR Code & Print Awareness Poster

1. Open your **live HTTPS deployed URL** in a browser and visit `/poster`.
2. Verify the URL box shows your public `https://...` address (not `localhost` or a temporary preview host).
3. Switch the language selector to **English**, **हिंदी**, or **ಕನ್ನಡ**, and click **Download Awareness Poster (PNG)** or **Print Poster**.
4. Test the printed QR code on two physical Android phones using the default camera app or Google Lens.

---

## Step 5: Customizing Final Synopsis Survey Questions

All survey question keys, option identifiers, and awareness scoring weights are centralized in:
- `src/config/surveyConfig.ts`
- Text labels in `src/translations/en.ts`, `src/translations/hi.ts`, and `src/translations/kn.ts`

If your guide requests wording updates before field surveys, edit the text inside `en.ts`, `hi.ts`, and `kn.ts` directly. Firestore schema compatibility and Admin Analytics charts stay intact automatically.

---

## Step 6: Build Android APK Using Capacitor

```bash
# 1. Install Capacitor packages
npm install @capacitor/core @capacitor/cli @capacitor/android

# 2. Build the production web bundle
npm run build

# 3. Add Android platform (run once)
npx cap add android

# 4. Sync latest web build into Android project
npx cap sync android

# 5. Open in Android Studio to generate debug/signed APK
npx cap open android
```

In Android Studio:
- Confirm `capacitor.config.ts` keeps `server.androidScheme: 'https'` so Firebase Auth and Firestore requests originate from HTTPS inside WebView.
- Build via **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
- Test on an Android API 26+ phone or emulator: verify language switching, survey submission to Firestore, external BBMP link opening outside the app, and admin login/dashboard.

---

## Optional: Cloud Functions (`backend/functions/`)

Core app features (surveys, authentication, analytics, CSV exports, QR codes, posters) run 100% on the **Firebase Spark (free) tier**. Deploy `backend/functions/` only if you later upgrade to Blaze and want server-side score auditing.
