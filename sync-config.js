/* ============================================================
   SYNC SETTINGS
   ------------------------------------------------------------
   FIREBASE_CONFIG turns on optional accounts (email and password,
   or Google). It's the "firebaseConfig" from the Firebase console
   (Project settings → Your apps). These values aren't secret: they
   name the project, and the security rules in
   firebase-setup/firestore.rules decide who can read and write what.
   Set it to null and the app works with no accounts at all: every
   checkmark just stays on each person's phone.

   LEGACY_ENDPOINT is the old Google Sheet (Apps Script) from before
   December 2026. It's only used for "Bring over my old checkmarks".
   Set it to '' to hide that once everyone has moved.

   After changing this file, bump CACHE_NAME in service-worker.js.
   ============================================================ */

let FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBtcZ1DPNvmEpHF2FQiPT8pzna4waLGT5k',
  authDomain: 'dailytogetherbibleapp.firebaseapp.com',
  projectId: 'dailytogetherbibleapp',
  storageBucket: 'dailytogetherbibleapp.firebasestorage.app',
  messagingSenderId: '391694346343',
  appId: '1:391694346343:web:820cbc899f7b1bb4ec8cc2',
};
let LEGACY_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxUH_et_Kbaz4ife73mPHAoTWw1EyJ05RDALMQJ6Ke8cKq_1QDBaQL9jIojeveF2a4Zmg/exec';
