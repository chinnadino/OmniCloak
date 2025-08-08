
'use server';

/**
 * @fileOverview A flow for logging password reset requests to Firestore.
 * This is a server-side action that can be called from the client to securely
 * log security-sensitive events.
 */

import { z } from 'genkit';
import { ai } from '@/ai/genkit';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

// Define the input schema for our flow.
const PasswordResetRequestInputSchema = z.object({
  email: z.string().describe('The email address for which the password reset was requested.'),
  status: z.enum(['success', 'failure']).describe('Whether the password reset email was sent successfully.'),
  errorReason: z.string().optional().describe('The reason for failure, if any.'),
});

// Define the TypeScript type from the schema.
export type PasswordResetRequestInput = z.infer<typeof PasswordResetRequestInputSchema>;

// Define and export the Genkit flow as a single server action.
export const logPasswordResetRequest = ai.defineFlow(
  {
    name: 'logPasswordResetRequestFlow',
    inputSchema: PasswordResetRequestInputSchema,
    outputSchema: z.void(), // This flow does not return any data to the client.
  },
  async (input) => {
    try {
      // Add a new document to the 'password_reset_events' collection.
      await addDoc(collection(db, 'password_reset_events'), {
        email: input.email,
        status: input.status,
        reason: input.errorReason || null, // Store the failure reason if it exists.
        timestamp: serverTimestamp(), // Use the server's timestamp for accuracy.
      });
      console.log(`Password reset event logged for ${input.email}`);
    } catch (e) {
      // If logging fails on the server, log the error to the server console.
      // We do not re-throw the error to the client, as the primary user action (getting an email)
      // is separate. This logging is for auditing.
      console.error('CRITICAL: Failed to log password reset request to Firestore:', e);
    }
  }
);
