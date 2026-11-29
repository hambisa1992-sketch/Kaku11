import { applicationDefault, cert, initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

function getFirebaseCredential() {
  // Prefer split Render environment variables. This also allows operators to
  // migrate away from a malformed legacy JSON value without downtime.
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

  const hasAnySplitCredential = Boolean(projectId || clientEmail || privateKey);
  if (hasAnySplitCredential) {
    if (!projectId || !clientEmail || !privateKey) {
      throw new Error(
        'Firebase credentials are incomplete. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY together.'
      );
    }

    if (projectId !== firebaseConfig.projectId) {
      throw new Error(
        'FIREBASE_PROJECT_ID does not match the Firebase project configured in the KAKU frontend.'
      );
    }

    return cert({
      projectId,
      clientEmail,
      // Render may store line breaks as escaped \\n sequences.
      privateKey: privateKey.replace(/\\n/g, '\n'),
    });
  }

  // Backward compatibility while existing deployments migrate to split vars.
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!serviceAccountJson) {
    return applicationDefault();
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountJson);
    if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
      throw new Error('The service account JSON is missing project_id, client_email, or private_key.');
    }
    if (serviceAccount.project_id !== firebaseConfig.projectId) {
      throw new Error(
        'FIREBASE_SERVICE_ACCOUNT_JSON belongs to a different Firebase project than the KAKU frontend.'
      );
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
