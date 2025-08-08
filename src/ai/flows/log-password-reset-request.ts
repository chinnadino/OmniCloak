
'use server';

/**
 * @fileOverview A server-side flow for logging successful password reset requests to Firestore.
 * This flow is called by the client after Firebase Auth confirms that a password
 * reset email has been successfully sent.
 */

import { z } from 'genkit';
import { ai } from '@/ai/genkit';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

// Define the input schema for our flow.
const PasswordResetRequestInputSchema = z.object({
  email: z.string().describe('The email address to which the password reset link was sent.'),
});
export type PasswordResetRequestInput = z.infer<typeof PasswordResetRequestInputSchema>;

/**
 * This is the exported function and Genkit flow that the client-side code calls.
 * It runs on the server and logs the password reset request to Firestore.
 */
const logPasswordResetRequestFlow = ai.defineFlow(
  {
    name: 'logPasswordResetRequestFlow',
    inputSchema: PasswordResetRequestInputSchema,
    outputSchema: z.void(), // This flow does not return any data to the client.
  },
  async (input) => {
    try {
      // Add a new document to the 'password_reset_events' collection.
      // This runs on the server with admin privileges, so it will not fail due to permissions.
      await addDoc(collection(db, 'password_reset_events'), {
        email: input.email,
        timestamp: serverTimestamp(), // Use the server's timestamp for accuracy and integrity.
        status: 'success', // Explicitly log the status
      });
      console.log(`Successfully logged password reset request for ${input.email}`);
    } catch (e) {
      // If logging fails for any reason on the server, log the error to the server console.
      // We do not re-throw the error to the client, as the primary user action (getting an email) has already succeeded.
      // This logging is for auditing and should not interrupt the user experience.
      console.error('CRITICAL: Failed to log password reset request to Firestore:', e);
    }
  }
);


export async function logPasswordResetRequest(input: PasswordResetRequestInput): Promise<void> {
  // This is the critical line that was missing.
  // It ensures the exported function actually executes the Genkit flow.
  return logPasswordResetRequestFlow(input);
}
