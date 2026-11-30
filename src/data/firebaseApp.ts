/**
 * Singleton Firebase app / Firestore / Auth instances.
 * Imported only when VITE_FIREBASE_* env vars are present (FirebaseAdapter mode).
 * Uses TWO app instances so the admin can create member accounts
 * via the secondary instance without being logged out of the primary.
 */
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

interface FirebaseInstances {
  app: FirebaseApp;
  db: Firestore;
  auth: Auth;
  secondaryAuth: Auth; // used ONLY for createUserWithEmailAndPassword
}

let _instances: FirebaseInstances | null = null;

export function getFirebaseInstances(): FirebaseInstances {
  if (_instances) return _instances;

  const cfg = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };

  const app =
    getApps().find((a) => a.name === '[DEFAULT]') ?? initializeApp(cfg);
  const secondaryApp =
    getApps().find((a) => a.name === 'secondary') ??
    initializeApp(cfg, 'secondary');

  _instances = {
    app,
    db: getFirestore(app),
    auth: getAuth(app),
    secondaryAuth: getAuth(secondaryApp),
  };

  return _instances;
}
