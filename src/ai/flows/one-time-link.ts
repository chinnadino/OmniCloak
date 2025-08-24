
'use server';
/**
 * @fileOverview A flow for creating and revealing one-time secrets.
 *
 * - createSecret - A function that stores a secret and returns a unique ID.
 * - revealSecret - A function that retrieves a secret by its ID and then deletes it.
 */

import {z} from 'genkit';
import { v4 as uuidv4 } from 'uuid';

// In-memory store for the secrets. This is viable for a single-process server
// environment like the Genkit dev server. It will reset if the server restarts.
const secretStore = new Map<string, string>();

export const CreateSecretInputSchema = z.object({
  message: z.string().describe('The secret message to store.'),
});
export type CreateSecretInput = z.infer<typeof CreateSecretInputSchema>;

export const CreateSecretOutputSchema = z.object({
  secretId: z.string().describe('The unique ID for the created secret.'),
});
export type CreateSecretOutput = z.infer<typeof CreateSecretOutputSchema>;


export const RevealSecretInputSchema = z.object({
  secretId: z.string().describe('The unique ID of the secret to reveal.'),
});
export type RevealSecretInput = z.infer<typeof RevealSecretInputSchema>;

export const RevealSecretOutputSchema = z.object({
  message: z.string().nullable().describe('The secret message, or null if not found.'),
});
export type RevealSecretOutput = z.infer<typeof RevealSecretOutputSchema>;


/**
 * Stores a secret message and returns a unique ID for it.
 * @param {CreateSecretInput} input The secret message to store.
 * @returns {Promise<CreateSecretOutput>} The unique ID of the stored secret.
 */
export async function createSecret(input: CreateSecretInput): Promise<CreateSecretOutput> {
  const secretId = uuidv4();
  secretStore.set(secretId, input.message);

  // Optional: Auto-delete after a certain time to prevent memory leaks
  setTimeout(() => {
    if (secretStore.has(secretId)) {
      secretStore.delete(secretId);
    }
  }, 3600 * 1000); // 1 hour

  return { secretId };
}


/**
 * Retrieves a secret message by its ID and immediately deletes it.
 * @param {RevealSecretInput} input The ID of the secret to reveal.
 * @returns {Promise<RevealSecretOutput>} The secret message, or null if it has already been viewed.
 */
export async function revealSecret(input: RevealSecretInput): Promise<RevealSecretOutput> {
  const { secretId } = input;
  
  if (secretStore.has(secretId)) {
    const message = secretStore.get(secretId)!;
    secretStore.delete(secretId); // Atomically get and delete
    return { message };
  }
  
  return { message: null };
}
