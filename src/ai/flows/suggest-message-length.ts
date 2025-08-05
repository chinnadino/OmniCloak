// Implemented by Gemini.
'use server';
/**
 * @fileOverview A flow that suggests the maximum character limit for a message based on the image size.
 *
 * - suggestMessageLength - A function that suggests the maximum character limit for a message.
 * - SuggestMessageLengthInput - The input type for the suggestMessageLength function.
 * - SuggestMessageLengthOutput - The return type for the suggestMessageLength function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestMessageLengthInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type SuggestMessageLengthInput = z.infer<typeof SuggestMessageLengthInputSchema>;

const SuggestMessageLengthOutputSchema = z.object({
  maxCharacters: z
    .number()
    .describe(
      'The suggested maximum number of characters for the message, based on the image size.'
    ),
});
export type SuggestMessageLengthOutput = z.infer<typeof SuggestMessageLengthOutputSchema>;

export async function suggestMessageLength(input: SuggestMessageLengthInput): Promise<SuggestMessageLengthOutput> {
  return suggestMessageLengthFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestMessageLengthPrompt',
  input: {schema: SuggestMessageLengthInputSchema},
  output: {schema: SuggestMessageLengthOutputSchema},
  prompt: `You are a helpful assistant that suggests the maximum number of characters that can be hidden within an image using steganography without significant quality loss.

  Given the following image, determine the maximum number of characters that can be embedded:

  Image: {{media url=photoDataUri}}

  Consider the image size and complexity when estimating the character limit. Return a conservative estimate to ensure minimal quality degradation.

  Do not explain your reasoning, only provide a number.`,
});

const suggestMessageLengthFlow = ai.defineFlow(
  {
    name: 'suggestMessageLengthFlow',
    inputSchema: SuggestMessageLengthInputSchema,
    outputSchema: SuggestMessageLengthOutputSchema,
    retries: 3,
  },
  async input => {
    const {output} = await prompt(input);
    return {
      maxCharacters: Math.round(output!.maxCharacters),
    };
  }
);
