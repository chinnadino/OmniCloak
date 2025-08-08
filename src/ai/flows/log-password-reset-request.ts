
'use server';

/**
 * @fileOverview A flow for logging password reset requests.
 *
 * - logPasswordResetRequest - A server-side function to log when a user requests a password reset.
 * - PasswordResetRequestInput - The input type for the logPasswordResetRequest function.
 */

import { z } from 'genkit';
import { ai } from '@/ai/genkit';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const PasswordResetRequestInputSchema = z.object({
  email: z.string().describe('The email address for which the password reset was requested.'),
  status: z.enum(['success', 'failure']).describe('Whether the password reset email was sent successfully.'),
  errorReason: z.string().optional().describe('The reason for failure, if any.'),
});

export type PasswordResetRequestInput = z.infer<typeof PasswordResetRequestInputSchema>;

export const logPasswordResetRequest = ai.defineFlow(
  {
    name: 'logPasswordResetRequestFlow',
    inputSchema: PasswordResetRequestInputSchema,
    outputSchema: z.void(),
  },
  async (input) => {
    try {
      await addDoc(collection(db, 'password_reset_events'), {
        email: input.email,
        status: input.status,
        reason: input.errorReason || null,
        timestamp: serverTimestamp(),
      });
      console.log(`Password reset event logged for ${input.email}`);
    } catch (e) {
      console.error('Failed to log password reset request:', e);
      // We do not re-throw the error to the client.
      // The primary action for the user (getting an email) is separate.
      // This logging is for auditing purposes.
    }
  }
);
