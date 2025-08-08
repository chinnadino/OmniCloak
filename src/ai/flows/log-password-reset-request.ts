// Implemented by Gemini.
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

// This is the main exported function that the client will call.
export async function logPasswordResetRequest(input: PasswordResetRequestInput): Promise<void> {
  // This was missing. The client was calling an empty function.
  // Now, it correctly invokes the Genkit flow.
  await logPasswordResetRequestFlow(input);
}

// This defines the Genkit flow that runs on the server.
const logPasswordResetRequestFlow = ai.defineFlow(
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
    } catch (e) {
      // Log the error on the server for debugging, but don't throw to the client.
      console.error('Failed to log password reset request:', e);
    }
  }
);
