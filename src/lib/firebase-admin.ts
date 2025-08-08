
import * as admin from 'firebase-admin';

// Important: This file should not be used on the client side.
// It contains server-side configuration for Firebase Admin SDK.

// Correct initialization for a managed server environment.
// It automatically uses the application's default credentials.
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const auth = admin.auth();

export { db, auth };
