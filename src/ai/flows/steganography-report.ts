
'use server';
/**
 * @fileOverview An AI flow that analyzes steganography settings and provides a report.
 *
 * - steganographyReport - A function that analyzes the encoding and provides a report.
 * - SteganographyReportInput - The input type for the steganographyReport function.
 * - SteganographyReport - The return type for the steganographyReport function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

export const SteganographyReportInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A data URI of the source image used for encoding. Must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  message: z.string().describe('The secret message that was hidden.'),
  passwordUsed: z.boolean().describe('Whether a password was used for encryption.'),
});
export type SteganographyReportInput = z.infer<typeof SteganographyReportInputSchema>;

export const SteganographyReportSchema = z.object({
  analysis: z.string().describe("A brief analysis of the steganography settings used, commenting on the balance between message length and image integrity."),
  detectabilityScore: z.number().min(0).max(10).describe("A score from 0 to 10 indicating how detectable the hidden message might be (0 being undetectable, 10 being easily detectable)."),
  bestPractice: z.string().describe("A security best practice or tip for sharing the encoded image securely."),
});
export type SteganographyReport = z.infer<typeof SteganographyReportSchema>;


const steganographyReportPrompt = ai.definePrompt({
  name: 'steganographyReportPrompt',
  input: {schema: SteganographyReportInputSchema},
  output: {schema: SteganographyReportSchema},
  prompt: `You are a cybersecurity expert specializing in steganography.
Analyze the following steganography operation and provide a concise report.

Image for analysis: {{media url=photoDataUri}}
Message length: {{message.length}} characters
Password used: {{#if passwordUsed}}Yes{{else}}No{{/if}}

Based on the image properties and the length of the message, generate a report.
- The analysis should comment on whether the message length is appropriate for the image size. A longer message in a small or simple image is more detectable.
- The detectability score should be higher if the message is long relative to the image size, or if the image has large areas of flat color.
- The best practice should be a practical tip, like "To ensure message integrity, share the image as a file attachment, not through messaging apps which compress images." or "Using a strong, unique password for each message significantly improves security."
`,
});

const steganographyReportFlow = ai.defineFlow(
  {
    name: 'steganographyReportFlow',
    inputSchema: SteganographyReportInputSchema,
    outputSchema: SteganographyReportSchema,
  },
  async (input) => {
    const {output} = await steganographyReportPrompt(input);
    return output!;
  }
);


export async function steganographyReport(
  input: SteganographyReportInput
): Promise<SteganographyReport> {
  return steganographyReportFlow(input);
}
