import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  ReCaptchaEnterpriseProvider,
  getToken,
  type AppCheck,
} from 'firebase/app-check';
const env = import.meta.env;
export const configured = Boolean(
  env.VITE_FIREBASE_API_KEY &&
  env.VITE_FIREBASE_PROJECT_ID &&
  env.VITE_FIREBASE_APP_ID,
);
let app: FirebaseApp | undefined;
let check: AppCheck | undefined;
export function firebaseApp() {
  if (app) return app;
  if (!configured) throw new Error('FirebaseSetupRequired');
  if (!import.meta.env.DEV && !env.VITE_RECAPTCHA_SITE_KEY)
    throw new Error('AppCheckSetupRequired');
  const instance = getApps().length
    ? getApp()
    : initializeApp({
        apiKey: env.VITE_FIREBASE_API_KEY,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
        appId: env.VITE_FIREBASE_APP_ID,
      });
  if (import.meta.env.DEV)
    (
      globalThis as typeof globalThis & {
        FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean;
      }
    ).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  check = initializeAppCheck(instance, {
    provider:
      env.VITE_RECAPTCHA_PROVIDER === 'enterprise'
        ? new ReCaptchaEnterpriseProvider(
            env.VITE_RECAPTCHA_SITE_KEY || 'development-debug-provider',
          )
        : new ReCaptchaV3Provider(
            env.VITE_RECAPTCHA_SITE_KEY || 'development-debug-provider',
          ),
    isTokenAutoRefreshEnabled: true,
  });
  app = instance;
  return app;
}
export async function checkAppCheck() {
  firebaseApp();
  if (!check) return false;
  await getToken(check);
  return true;
}
