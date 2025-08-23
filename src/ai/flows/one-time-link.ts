'use server';
/**
 * @fileOverview A Genkit flow for creating and revealing one-time secrets using an in-memory store.
 *
 * - createSecret - A function that stores a secret in memory and returns a unique ID.
 * - revealSecret - A function that retrieves a secret from memory and deletes it atomically.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';

// In-memory store for secrets.
// NOTE: This is volatile. Secrets will be lost if the server instance restarts.
// This is acceptable and even desirable for a one-time secret system.
const secretStore = new Map<string, string>();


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
  const secretId = uuidv4();
  secretStore.set(secretId, input.secret);
  
  // Optional: Set a timeout to auto-delete the secret after a certain period
  setTimeout(() => {
    if (secretStore.has(secretId)) {
        secretStore.delete(secretId);
    }
  }, 1000 * 60 * 60); // Secret expires after 1 hour

  return { secretId };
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
  if (!input.secretId || !secretStore.has(input.secretId)) {
    return { secret: null };
  }

  const secret = secretStore.get(input.secretId);
  secretStore.delete(input.secretId); // Atomically retrieve and delete

  return { secret: secret || null };
}
