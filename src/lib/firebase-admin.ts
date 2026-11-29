import { applicationDefault, cert, initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

function getFirebaseCredential() {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();

  if (!serviceAccountJson) {
    return applicationDefault();
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountJson);
    if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
      throw new Error('The service account JSON is missing project_id, client_email, or private_key.');
    }
    return cert(serviceAccount);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid service account JSON.';
    throw new Error(`FIREBASE_SERVICE_ACCOUNT_JSON is invalid: ${message}`);
  }
}

if (!getApps().length) {
  initializeApp({
    credential: getFirebaseCredential(),
    projectId: firebaseConfig.projectId,
  });
}

export const adminAuth = getAuth();
