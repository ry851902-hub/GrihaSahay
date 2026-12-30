/**
 * Capacitor configuration for building the TAX SAHAY Android APK.
 * Install Capacitor packages when packaging Android:
 *   npm install @capacitor/core @capacitor/cli @capacitor/android
 */
const config = {
  appId: 'edu.acharya.taxsahay',
  appName: 'TAX SAHAY',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
