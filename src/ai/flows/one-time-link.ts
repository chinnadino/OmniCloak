
'use server';
/**
 * @fileOverview A Genkit flow for creating and revealing one-time secrets using Firestore.
 *
 * - createSecret - A function that stores a secret in Firestore and returns a unique ID.
 * - revealSecret - A function that retrieves a secret from Firestore and deletes it atomically.
 */

import { z } from 'zod';
import { db } from '@/lib/firebase';
import { collection, doc, getDoc, setDoc, deleteDoc, runTransaction } from 'firebase/firestore';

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
  const secretsCollection = collection(db, 'one_time_secrets');
  // Firestore can auto-generate a unique ID for us
  const newSecretRef = doc(secretsCollection);
  
  // Set an expiration time for the secret (e.g., 1 hour from now)
  const expiration = new Date();
  expiration.setHours(expiration.getHours() + 1);

  await setDoc(newSecretRef, {
    secret: input.secret,
    createdAt: new Date(),
    expiresAt: expiration,
  });

  return { secretId: newSecretRef.id };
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
  
  const secretRef = doc(db, 'one_time_secrets', input.secretId);

  try {
    const secret = await runTransaction(db, async (transaction) => {
        const secretDoc = await transaction.get(secretRef);

        if (!secretDoc.exists()) {
            // Document doesn't exist, so it was either invalid or already revealed.
            return null;
        }

        // Atomically delete the document after getting its data.
        transaction.delete(secretRef);
        
        return secretDoc.data().secret as string;
    });

    return { secret };

  } catch (error) {
    console.error("Transaction failed: ", error);
    return { secret: null };
  }
}
