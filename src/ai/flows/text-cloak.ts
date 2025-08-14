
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

const CoverStoryStyleSchema = z.enum([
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
  prompt: `You are an expert in steganography. Your task is to hide a secret message within a cover text.
The hiding method is simple: the first letter of each word in the generated text must spell out the secret message.

RULES:
1.  The generated text must perfectly match the requested style: {{coverStory}}.
2.  The first letter of EVERY word in the output must correspond to a letter in the secret message, in order.
3.  The secret message provided is a continuous string of letters, with no spaces.
4.  The generated text must appear natural and unsuspicious for the chosen style.
5.  Do NOT include any titles, headers, or explanations. Only output the final cloaked text.

SECRET MESSAGE: {{{secretMessage}}}
COVER STORY STYLE: {{{coverStory}}}

Example:
Secret Message: "weneedsupplies"
Cover Story: "Shopping List"
Output: "Walnuts, eggs, nectarines, envelopes, extension cords, dish soap. Sour cream, unsalted butter, paper plates, plastic wrap, lemons, ice, extra salt."
`,
});

const textCloakFlow = ai.defineFlow(
  {
    name: 'textCloakFlow',
    inputSchema: TextCloakInputSchema,
    outputSchema: TextCloakOutputSchema,
  },
  async (input) => {
    // Sanitize the message to only include letters and make it lowercase.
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
