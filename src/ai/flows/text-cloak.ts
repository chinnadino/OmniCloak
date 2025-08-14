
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
  secretMessage: z.string().describe('A placeholder, the AI will just generate text in the chosen style.'),
  coverStory: CoverStoryStyleSchema.describe('The style of the cover text to generate.'),
});
export type TextCloakInput = z.infer<typeof TextCloakInputSchema>;

const TextCloakOutputSchema = z.object({
  cloakedText: z.string().describe('The generated text to be used as a cover.'),
});
export type TextCloakOutput = z.infer<typeof TextCloakOutputSchema>;


const textCloakPrompt = ai.definePrompt({
  name: 'textCloakPrompt',
  input: {schema: TextCloakInputSchema},
  output: {schema: TextCloakOutputSchema},
  prompt: `You are a creative writer. Your task is to generate a short, natural-sounding piece of text based on a requested style.
This text will be used as a "cover story" for a secret message.

RULES:
1.  The generated text must perfectly match the requested style: {{coverStory}}.
2.  The text should be a reasonable length, about 30-60 words.
3.  Do NOT include any titles, headers, or explanations. Only output the final text.
4.  Do NOT mention anything about secret messages or steganography.

COVER STORY STYLE: {{{coverStory}}}
`,
});

const textCloakFlow = ai.defineFlow(
  {
    name: 'textCloakFlow',
    inputSchema: TextCloakInputSchema,
    outputSchema: TextCloakOutputSchema,
  },
  async (input) => {
    const {output} = await textCloakPrompt(input);
    return output!;
  }
);


export async function textCloak(
  input: TextCloakInput
): Promise<TextCloakOutput> {
  return textCloakFlow(input);
}
