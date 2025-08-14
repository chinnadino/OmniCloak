
'use server';
/**
 * @fileOverview An AI flow that analyzes an image and suggests an ideal message length for steganography.
 *
 * - suggestIdealLength - A function that analyzes an image and provides a suggestion.
 * - SuggestIdealLengthInput - The input type for the suggestIdealLength function.
 * - SuggestIdealLengthOutput - The return type for the suggestIdealLength function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestIdealLengthInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A data URI of the source image to analyze. Must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'"
    ),
  maxCapacity: z.number().describe("The maximum theoretical character capacity of the image.")
});
export type SuggestIdealLengthInput = z.infer<typeof SuggestIdealLengthInputSchema>;

const SuggestIdealLengthOutputSchema = z.object({
  idealLength: z.number().describe("The suggested ideal number of characters to hide in the image for a good balance of capacity and stealth."),
  explanation: z.string().describe("A brief explanation for why this length was suggested, based on the image's properties."),
});
export type SuggestIdealLengthOutput = z.infer<typeof SuggestIdealLengthOutputSchema>;


const suggestIdealLengthPrompt = ai.definePrompt({
  name: 'suggestIdealLengthPrompt',
  input: {schema: SuggestIdealLengthInputSchema},
  output: {schema: SuggestIdealLengthOutputSchema},
  model: 'googleai/gemini-2.0-flash',
  prompt: `You are a cybersecurity expert specializing in steganography. Your task is to analyze an image and suggest an ideal secret message length.

The absolute maximum capacity of this image is {{maxCapacity}} characters. Hiding that much data is very likely to be detectable.

Your goal is to suggest a length that balances hiding a useful amount of data with minimizing the risk of detection.

Analyze the provided image: {{media url=photoDataUri}}

Consider the following factors:
- **Complexity and Texture:** Images with high detail, noise, and complex textures (like forests, crowds, wrinkled fabric) can hide more data than images with large areas of flat, solid color (like a clear sky or a cartoon).
- **Detectability:** Using more than 25-30% of the maximum capacity starts to become statistically detectable. A safer range is often 10-20%.

Based on your analysis of the image's visual characteristics, provide an 'idealLength' and a short 'explanation'. The ideal length should be a specific number. The explanation should be a single sentence, like "This image has a lot of texture, allowing for a longer message," or "The large areas of flat color in this image make it better for a shorter, more discreet message."
`,
});

const suggestIdealLengthFlow = ai.defineFlow(
  {
    name: 'suggestIdealLengthFlow',
    inputSchema: SuggestIdealLengthInputSchema,
    outputSchema: SuggestIdealLengthOutputSchema,
  },
  async (input) => {
    const {output} = await suggestIdealLengthPrompt(input);
    return output!;
  }
);


export async function suggestIdealLength(
  input: SuggestIdealLengthInput
): Promise<SuggestIdealLengthOutput> {
  return suggestIdealLengthFlow(input);
}
