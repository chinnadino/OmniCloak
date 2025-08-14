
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
  prompt: `You are a master of steganography, skilled at hiding messages in plain sight. Your task is to embed a secret message into a cover text that is completely natural and does not arouse suspicion.

You will hide the secret message using the first letter of certain words.

**Crucially, do not use the first letter of every consecutive word.** This is too easy to detect. Instead, you must intelligently space out the words that carry the message. Add plausible filler words, sentences, or items between the key words to make the pattern undetectable to a human reader. The final text must be natural for the chosen style.

Rules:
1. The generated text's style must perfectly match the requested "cover story" style.
2. The first letter of certain words, when read in order, must spell out the secret message.
3. Ignore punctuation and capitalization in the secret message. Only use the letters a-z.
4. The final text must sound natural and be long enough to plausibly contain the message without looking forced.
5. Do not include any introductory text, titles, or explanations. Output only the final cloaked text.

Secret Message to hide: {{{secretMessage}}}
Cover Story Style: {{{coverStory}}}

Example:
Secret Message: "send help"
Cover Story: "Shopping List"
Output: "We need some basics for the week. First, grab a carton of salmon, a dozen eggs, maybe some napkins and dish soap. Also, don't forget hamburgers for dinner tonight, along with some english muffins. We're also out of lettuce. Finally, pick up some paper towels."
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
