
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

  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY || '{}');

  return admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`,
    projectId: firebaseConfig.projectId,
  });
}

const app = getFirebaseAdmin();
const db = admin.firestore(app);
const auth = admin.auth(app);

export { db, auth };
