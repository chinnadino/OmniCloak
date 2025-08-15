'use server';
/**
 * @fileOverview An AI flow that generates a plausible decoy message from a user prompt.
 *
 * - generateDecoyText - A function that handles the decoy text generation process.
 * - GenerateDecoyTextInput - The input type for the generateDecoyText function.
 * - GenerateDecoyTextOutput - The return type for the generateDecoyText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateDecoyTextInputSchema = z.object({
  prompt: z.string().describe('The user-provided theme or topic for the decoy message (e.g., "meeting reminder", "shopping list").'),
});
export type GenerateDecoyTextInput = z.infer<typeof GenerateDecoyTextInputSchema>;

const GenerateDecoyTextOutputSchema = z.object({
  decoyText: z.string().describe('The AI-generated text to be used as a decoy message.'),
});
export type GenerateDecoyTextOutput = z.infer<typeof GenerateDecoyTextOutputSchema>;


const decoyTextPrompt = ai.definePrompt({
  name: 'decoyTextPrompt',
  input: {schema: GenerateDecoyTextInputSchema},
  output: {schema: GenerateDecoyTextOutputSchema},
  prompt: `You are a creative writer assisting a user in creating a short, natural-sounding message.
This message will be used as a decoy to hide other information, so it should appear completely normal and unremarkable.

RULES:
1.  The generated text should be based on the user's requested topic: {{{prompt}}}.
2.  The text should be a reasonable length for a quick note or message, about 20-40 words.
3.  Do NOT include any titles, headers, or quotation marks. Only output the final text.
4.  Do NOT mention anything about secrets, decoys, or security.
5.  The tone should be casual and everyday.

TOPIC: {{{prompt}}}
`,
});

const generateDecoyTextFlow = ai.defineFlow(
  {
    name: 'generateDecoyTextFlow',
    inputSchema: GenerateDecoyTextInputSchema,
    outputSchema: GenerateDecoyTextOutputSchema,
  },
  async (input) => {
    const {output} = await decoyTextPrompt(input);
    return output!;
  }
);


export async function generateDecoyText(
  input: GenerateDecoyTextInput
): Promise<GenerateDecoyTextOutput> {
  return generateDecoyTextFlow(input);
}
