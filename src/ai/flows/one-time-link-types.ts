'use server';
/**
 * @fileOverview Types and schemas for the one-time secret link flow.
 */

import {z} from 'genkit';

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
