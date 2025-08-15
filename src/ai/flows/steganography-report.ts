
'use server';
/**
 * @fileOverview A security analysis AI agent that generates a steganography report.
 *
 * - generateSteganographyReport - A function that handles the report generation process.
 * - SteganographyReportInput - The input type for the generateSteganographyReport function.
 * - SteganographyReportOutput - The return type for the generateSteganographyReport function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SteganographyReportInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A data URI of the image that has been analyzed. Must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'"
    ),
  secretMessage: z.string().describe("The secret message that was hidden in the image."),
});
export type SteganographyReportInput = z.infer<typeof SteganographyReportInputSchema>;

const SteganographyReportOutputSchema = z.object({
  report: z.object({
    title: z.string().describe("A creative, catchy title for the security report. e.g. 'Stealth Operations Brief'"),
    summary: z.string().describe("A one-paragraph summary of the steganographic operation, written in a professional, security-focused tone."),
    vulnerabilityAssessment: z.string().describe("A short (2-3 sentence) assessment of the potential vulnerabilities or risks. This should include a mention of how image compression on social media can destroy the hidden data."),
  }),
});
export type SteganographyReportOutput = z.infer<typeof SteganographyReportOutputSchema>;


const steganographyReportPrompt = ai.definePrompt({
  name: 'steganographyReportPrompt',
  input: {schema: SteganographyReportInputSchema},
  output: {schema: SteganographyReportOutputSchema},
  model: 'googleai/gemini-2.0-flash',
  prompt: `You are a top-tier cybersecurity analyst codenamed "GhostFox". Your specialization is steganography and data concealment.

You have just completed an operation to hide a secret message within an image file. Your task is to generate a concise, professional after-action report.

Analyze the provided image: {{media url=photoDataUri}}

The secret message is: "{{secretMessage}}"

RULES FOR THE REPORT:
1.  **Title**: Create a cool, spy-themed title for this report.
2.  **Summary**: Write a one-paragraph summary. Mention the successful embedding of the payload (the secret message) into the cover medium (the image). Analyze the image's suitability for the task (e.g., "The high-frequency details in the provided image made it an excellent candidate for LSB encoding...").
3.  **Vulnerability Assessment**: Briefly state the primary risk. This MUST include a warning that social media platforms or messaging apps often use compression that will corrupt or destroy the hidden data, making the message irrecoverable.

Generate the report sections as requested by the output schema.
`,
});

const generateSteganographyReportFlow = ai.defineFlow(
  {
    name: 'generateSteganographyReportFlow',
    inputSchema: SteganographyReportInputSchema,
    outputSchema: SteganographyReportOutputSchema,
  },
  async (input) => {
    const {output} = await steganographyReportPrompt(input);
    return output!;
  }
);


export async function generateSteganographyReport(
  input: SteganographyReportInput
): Promise<SteganographyReportOutput> {
  return generateSteganographyReportFlow(input);
}
