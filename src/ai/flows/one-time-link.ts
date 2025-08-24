
'use server';
/**
 * @fileOverview A Genkit flow for creating and revealing one-time secrets.
 *
 * - createSecret - A function that stores a secret in memory and returns a unique ID.
 * - revealSecret - A function that retrieves a secret from memory and deletes it.
 */
import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {v4 as uuidv4} from 'uuid';

// In-memory store for secrets.
// NOTE: In a real-world, multi-server environment, this should be replaced
// with a persistent, shared store like Redis or Firestore.
const secretStore = new Map<string, string>();

const CreateSecretInputSchema = z.object({
  secret: z.string().describe('The secret message to be stored.'),
});
export type CreateSecretInput = z.infer<typeof CreateSecretInputSchema>;

const CreateSecretOutputSchema = z.object({
  secretId: z.string().describe('The unique ID for the stored secret.'),
});
export type CreateSecretOutput = z.infer<typeof CreateSecretOutputSchema>;

const RevealSecretInputSchema = z.object({
  secretId: z.string().describe('The unique ID of the secret to reveal.'),
});
export type RevealSecretInput = z.infer<typeof RevealSecretInputSchema>;

const RevealSecretOutputSchema = z.object({
  secret: z
    .string()
    .nullable()
    .describe(
      'The retrieved secret message, or null if it has already been viewed.'
    ),
});
export type RevealSecretOutput = z.infer<typeof RevealSecretOutputSchema>;

const createSecretFlow = ai.defineFlow(
  {
    name: 'createSecretFlow',
    inputSchema: CreateSecretInputSchema,
    outputSchema: CreateSecretOutputSchema,
  },
  async input => {
    const secretId = uuidv4();
    secretStore.set(secretId, input.secret);

    // Set a timeout to automatically delete the secret after 1 hour if not viewed
    setTimeout(() => {
      if (secretStore.has(secretId)) {
        secretStore.delete(secretId);
        console.log(`Expired and deleted secret: ${secretId}`);
      }
    }, 3600 * 1000);

    return {secretId};
  }
);


const revealSecretFlow = ai.defineFlow(
  {
    name: 'revealSecretFlow',
    inputSchema: RevealSecretInputSchema,
    outputSchema: RevealSecretOutputSchema,
  },
  async ({secretId}) => {
    if (secretStore.has(secretId)) {
      const secret = secretStore.get(secretId)!;
      secretStore.delete(secretId); // The secret is consumed and deleted
      return {secret};
    }
    return {secret: null};
  }
);


// Exported functions for client-side use
export async function createSecret(input: CreateSecretInput): Promise<CreateSecretOutput> {
    return createSecretFlow(input);
}

export async function revealSecret(input: RevealSecretInput): Promise<RevealSecretOutput> {
    return revealSecretFlow(input);
}
