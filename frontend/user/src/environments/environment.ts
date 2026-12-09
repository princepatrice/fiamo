import type { AppEnvironment } from "../app/app-interfaces";

/**
 * Production build settings. `useSampleData` is false so the site reads the
 * real Cloud Functions; flip it to true only to demo the fictional sample
 * catalogue. The Firebase web config is public client configuration, not a
 * secret; it is kept here for later Firebase features and is not used by the
 * HTTP data layer. Analytics is deliberately not configured.
 */
export const environment: AppEnvironment = {
  apiBaseUrl: "https://us-central1-fiamo-576f0.cloudfunctions.net",
  debug: false,
  firebase: {
    apiKey: "AIzaSyCvgFBA-PkZupXgtB7L4WFTcqgsh7uN6s0",
    appId: "1:654964837124:web:0fa404c68ee538b910de51",
    authDomain: "fiamo-576f0.firebaseapp.com",
    messagingSenderId: "654964837124",
    projectId: "fiamo-576f0",
    storageBucket: "fiamo-576f0.firebasestorage.app",
  },
  production: true,
  useSampleData: false,
};
