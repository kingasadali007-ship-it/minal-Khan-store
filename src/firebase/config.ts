import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  Firestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Ensure Firebase App is initialized exactly once
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Cloud Firestore with experimentalAutoDetectLongPolling and persistentLocalCache.
// 1. experimentalAutoDetectLongPolling lets Firestore use streaming when supported and fall back to
//    long-polling only when a proxy/firewall requires it, avoiding unnecessary 10s long-poll timeouts.
// 2. persistentLocalCache (IndexedDB) dramatically reduces document read charges by serving cached
//    documents locally on page reloads/reconnects and only reading changed documents from the network.
let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(
    app,
    {
      ignoreUndefinedProperties: true,
      experimentalAutoDetectLongPolling: true,
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  // If Firestore instance already exists or persistent cache is unsupported in this environment, retrieve instance
  try {
    firestoreInstance = initializeFirestore(
      app,
      {
        ignoreUndefinedProperties: true,
        experimentalAutoDetectLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    firestoreInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = firestoreInstance;
export const auth = getAuth(app);

