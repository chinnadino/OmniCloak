
'use server';
/**
 * @fileOverview An AI flow that hides a secret message within a generated cover text.
 *
 * - textCloak - A function that handles the text cloaking process.
 * - TextCloakInput - The input type for the textCloak function.
 * - TextCloakOutput - The return type for the textCloak function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

export const CoverStoryStyleSchema = z.enum([
    "Shopping List",
    "Short Poem",
    "Bug Report",
    "Business Email",
    "Recipe",
]);
export type CoverStoryStyle = z.infer<typeof CoverStoryStyleSchema>;

const TextCloakInputSchema = z.object({
  secretMessage: z.string().describe('The secret message to hide.'),
  coverStory: CoverStoryStyleSchema.describe('The style of the cover text to generate.'),
});
export type TextCloakInput = z.infer<typeof TextCloakInputSchema>;

const TextCloakOutputSchema = z.object({
  cloakedText: z.string().describe('The generated text containing the hidden message.'),
});
export type TextCloakOutput = z.infer<typeof TextCloakOutputSchema>;


const textCloakPrompt = ai.definePrompt({
  name: 'textCloakPrompt',
  input: {schema: TextCloakInputSchema},
  output: {schema: TextCloakOutputSchema},
  prompt: `You are a creative writer who specializes in steganography. Your task is to hide a secret message inside a plausible-sounding cover text.

You will embed the secret message using the first letter of each word. You must follow these rules strictly:
1.  The generated text's style must match the requested "cover story" style.
2.  The first letter of consecutive words in your generated text must spell out the secret message.
3.  Ignore punctuation and capitalization in the secret message. Only use the letters a-z.
4.  The generated text should be natural and not obviously constructed. It should be long enough to plausibly contain the message.
5.  Do not include any introductory text, just the final cloaked text.

Secret Message to hide: {{{secretMessage}}}
Cover Story Style: {{{coverStory}}}

Example:
Secret Message: "send help"
Cover Story: "Shopping List"
Output: "Salmon, Eggs, Napkins, Dish soap. Hamburgers, English muffins, Lettuce, Paper towels."
`,
});

const textCloakFlow = ai.defineFlow(
  {
    name: 'textCloakFlow',
    inputSchema: TextCloakInputSchema,
    outputSchema: TextCloakOutputSchema,
  },
  async (input) => {
    // Sanitize the message to only include letters and spaces, and make it lowercase.
    const sanitizedMessage = input.secretMessage.replace(/[^a-zA-Z]/g, '').toLowerCase();

    if (!sanitizedMessage) {
        throw new Error("Secret message must contain at least one letter.");
    }

    const {output} = await textCloakPrompt({
        ...input,
        secretMessage: sanitizedMessage,
    });
    return output!;
  }
);


export async function textCloak(
  input: TextCloakInput
): Promise<TextCloakOutput> {
  return textCloakFlow(input);
}
