
'use server';

import { db } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

/**
 * Logs a password reset request to Firestore.
 * This is a Server Action and runs on the server with admin privileges.
 * @param email The email address of the user requesting the password reset.
 */
export async function logPasswordResetRequest(email: string) {
  if (!email) {
    // Don't log if the email is empty.
    return;
  }
  
  if (!db) {
    console.error("Firestore admin is not initialized. Skipping log.");
    // In a real app, you might want to throw an error or handle this differently
    return { error: "Server configuration error." };
  }

  try {
    const logData = {
      email: email,
      timestamp: FieldValue.serverTimestamp(),
      status: 'success', // Always success if the email is sent
    };
    await db.collection('password_reset_events').add(logData);
    return { success: true };
  } catch (error) {
    console.error("Failed to log password reset request:", error);
    // We don't throw the error here because logging failure should not
    // prevent the user from getting the reset email feedback.
    return { error: "Failed to log request." };
  }
}
