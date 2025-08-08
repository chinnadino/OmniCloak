
import * as admin from 'firebase-admin';

// Important: This file should not be used on the client side.
// It contains server-side configuration for Firebase Admin SDK.

const firebaseConfig = {
  "projectId": "imagecloak",
  "appId": "1:731484183221:web:8cedb3dd9cc0f266f07cfc",
  "storageBucket": "imagecloak.firebasestorage.app",
  "apiKey": "AIzaSyAvrYalnXFloKIUsXIFoQz4qlxZ5kXhhHk",
  "authDomain": "imagecloak.firebaseapp.com",
  "measurementId": "G-9DNXHL97E1",
  "messagingSenderId": "731484183221"
};

function getFirebaseAdmin() {
  if (admin.apps.length > 0) {
    return admin.app();
  }

  const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!serviceAccountKey) {
    console.warn("FIREBASE_SERVICE_ACCOUNT_KEY environment variable is not set. Admin SDK will not be initialized.");
    // Return a mock or null object to avoid crashing the app during development
    // if you don't need admin features locally. Or ensure the env var is set.
    return null; 
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountKey);
    return admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`,
      projectId: firebaseConfig.projectId,
    });
  } catch (error) {
    console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:", error);
    return null;
  }
}

const app = getFirebaseAdmin();
const db = app ? admin.firestore(app) : null;
const auth = app ? admin.auth(app) : null;

export { db, auth };
