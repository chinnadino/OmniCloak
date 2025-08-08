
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

let db: admin.firestore.Firestore;
let auth: admin.auth.Auth;

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`,
    projectId: firebaseConfig.projectId,
  });
}

db = admin.firestore();
auth = admin.auth();

export { db, auth };
