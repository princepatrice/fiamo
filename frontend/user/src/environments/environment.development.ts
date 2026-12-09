import type { AppEnvironment } from "../app/app-interfaces";

/**
 * Development settings, swapped in by angular.json for `ng serve`.
 * `useSampleData` is true by default so the site works before the backend
 * holds any data; set it to false to read the local Functions emulator at
 * `apiBaseUrl`. `debug` turns on verbose logging in the browser console.
 */
export const environment: AppEnvironment = {
  apiBaseUrl: "http://127.0.0.1:5001/fiamo-576f0/us-central1",
  debug: true,
  firebase: {
    apiKey: "AIzaSyCvgFBA-PkZupXgtB7L4WFTcqgsh7uN6s0",
    appId: "1:654964837124:web:0fa404c68ee538b910de51",
    authDomain: "fiamo-576f0.firebaseapp.com",
    messagingSenderId: "654964837124",
    projectId: "fiamo-576f0",
    storageBucket: "fiamo-576f0.firebasestorage.app",
  },
  production: false,
  useSampleData: true,
};
