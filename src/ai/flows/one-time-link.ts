'use server';
/**
 * @fileOverview A Genkit flow for creating and revealing one-time secrets.
 *
 * - createSecret - A function that stores a secret in Firestore and returns a unique ID.
 * - revealSecret - A function that retrieves a secret from Firestore and deletes it atomically.
 */

import { adminDb } from '@/lib/firebase-admin';
import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { collection, doc, runTransaction } from 'firebase/firestore';


const CreateSecretInputSchema = z.object({
  secret: z.string().describe('The secret message to be stored.'),
});
export type CreateSecretInput = z.infer<typeof CreateSecretInputSchema>;

const CreateSecretOutputSchema = z.object({
  secretId: z.string().describe('The unique ID for the stored secret.'),
});
export type CreateSecretOutput = z.infer<typeof CreateSecretOutputSchema>;


export async function createSecret(
  input: CreateSecretInput
): Promise<CreateSecretOutput> {
  const secretRef = doc(collection(adminDb, 'one_time_secrets'));

  await secretRef.set({
    secret: input.secret,
    createdAt: new Date(),
  });

  return { secretId: secretRef.id };
}


const RevealSecretInputSchema = z.object({
  secretId: z.string().describe('The unique ID of the secret to reveal.'),
});
export type RevealSecretInput = z.infer<typeof RevealSecretInputSchema>;

const RevealSecretOutputSchema = z.object({
  secret: z.string().nullable().describe('The retrieved secret message, or null if it has already been viewed.'),
});
export type RevealSecretOutput = z.infer<typeof RevealSecretOutputSchema>;


export async function revealSecret(
  input: RevealSecretInput
): Promise<RevealSecretOutput> {
  if (!input.secretId) {
    return { secret: null };
  }
  
  const secretRef = doc(adminDb, 'one_time_secrets', input.secretId);

  try {
    const secret = await runTransaction(adminDb, async (transaction) => {
        const secretDoc = await transaction.get(secretRef);

        if (!secretDoc.exists()) {
            return null; // Document doesn't exist, already been burned or never existed.
        }

        const data = secretDoc.data();
        // Delete the document within the same transaction to ensure atomicity
        transaction.delete(secretRef);
        
        return data.secret;
    });

    return { secret: secret || null };
  } catch (error) {
    console.error("Transaction failed: ", error);
    return { secret: null };
  }
}
