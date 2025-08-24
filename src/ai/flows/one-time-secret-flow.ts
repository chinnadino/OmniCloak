'use server';
/**
 * @fileOverview A Genkit flow for creating and revealing one-time secrets
 * by wrapping the one-time-secret service.
 */
import {ai} from '@/ai/genkit';
import {z} from 'zod';
import {
  createSecret as createSecretService,
  revealSecret as revealSecretService,
} from '@/services/one-time-secret';

// === Schemas ===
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

// === Flows ===
const createSecretFlow = ai.defineFlow(
  {
    name: 'createSecretFlow',
    inputSchema: CreateSecretInputSchema,
    outputSchema: CreateSecretOutputSchema,
  },
  async ({secret}) => {
    const secretId = createSecretService(secret);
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
    const secret = revealSecretService(secretId);
    return {secret};
  }
);

// === Exported Functions ===
export async function createSecret(
  input: CreateSecretInput
): Promise<CreateSecretOutput> {
  return createSecretFlow(input);
}

export async function revealSecret(
  input: RevealSecretInput
): Promise<RevealSecretOutput> {
  return revealSecretFlow(input);
}
