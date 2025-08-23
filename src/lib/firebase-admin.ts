import * as admin from 'firebase-admin';

// This function initializes the Firebase Admin SDK and returns the app instance.
// It ensures that initialization only happens once.
function getAdminApp(): admin.app.App {
  if (admin.apps.length > 0) {
    return admin.apps[0] as admin.app.App;
  }
  
  // In a Google Cloud environment (like Firebase App Hosting),
  // initializeApp() will automatically use the project's service account credentials.
  const app = admin.initializeApp();
  return app;
}

const adminApp = getAdminApp();
const adminDb = admin.firestore();

export { adminApp, adminDb };
