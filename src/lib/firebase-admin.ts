import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// KAKU's backend currently uses Firebase Admin only for verifyIdToken().
// ID-token verification needs the Firebase project ID and Google's public
// signing certificates; it does not need a service-account private key.
// Do not initialize privileged Admin operations here. If KAKU later needs
// user management, custom-token signing, or other privileged Firebase APIs,
// add a separately provisioned workload identity/service-account credential.
if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

export const adminAuth = getAuth();
