# ImageCloak: Secure Steganography Tool

ImageCloak is a web application that allows you to securely hide secret messages within images using steganography. It provides tools to both encode (embed) a message into an image and decode (extract) a hidden message from one. The application is enhanced with AI to provide suggestions for optimal encoding.

---

## Core Features

- **Secure Login & Signup**: The application includes user interface components for user authentication, providing a clear entry point for new and returning users.
- **Image Steganography**:
  - **Encode**: Upload an image and type a secret message. The application embeds the message's binary data into the least significant bits (LSBs) of the image's pixels. The output is a new PNG image that looks identical to the original but contains the hidden data.
  - **Decode**: Upload a previously encoded image to extract the hidden message.
- **AI-Powered Assistance**:
  - **Optimal Message Length**: Before encoding, an AI-powered flow analyzes the uploaded image to suggest the maximum number of characters that can be hidden without significantly degrading image quality.
  - **Encoding Advisor**: After encoding, another AI flow provides an analysis of the settings used, offering insights for future use.
- **Responsive UI**: The interface is designed to be intuitive and responsive, with clear loading states and feedback for all operations.
- **Performant Background Processing**: Computationally intensive tasks like encoding and decoding are performed in the background using Web Workers. This prevents the user interface from freezing, even when processing large images.

---

## Technologies & Languages Used

This project is built with a modern web development stack, leveraging the strengths of each technology.

-   **Primary Language**: **TypeScript** is used for its strong typing, which enhances code quality and developer productivity. **JavaScript** is used for the Web Worker files.

-   **Frontend Framework**: **Next.js** (with **React**) provides the foundation for the application. It uses the App Router for efficient, server-centric routing and rendering.

-   **Styling**:
    -   **Tailwind CSS**: A utility-first CSS framework for rapidly building custom designs.
    -   **ShadCN UI**: A collection of beautifully designed, accessible, and reusable UI components built on top of Tailwind CSS and Radix UI.
    -   **Lucide React**: Provides a library of clean and consistent icons.

-   **Generative AI**:
    -   **Genkit**: A framework from Google for building production-ready AI-powered features. It is used to orchestrate calls to the Gemini AI models.
    -   **Google AI (Gemini)**: The underlying large language models that power the AI analysis features in the application.

-   **Asynchronous Operations**:
    -   **Web Workers**: Used to run the heavy image processing logic for encoding and decoding in the background, ensuring the main application thread remains unblocked and the UI stays responsive.

---

## Running Locally

To run this project in a local development environment using Visual Studio Code, follow these steps.

### Prerequisites

-   [Node.js](https://nodejs.org/) (version 18 or higher recommended)
-   [npm](https://www.npmjs.com/) (usually comes with Node.js)
-   An active [Firebase Project](https://console.firebase.google.com/) with Authentication enabled.
-   A [Google AI Gemini API Key](https://ai.google.dev/gemini-api/docs/api-key).

### 1. Setup

**Install Dependencies:**
Open a terminal in the project's root directory and run the following command to install all the necessary packages:
```bash
npm install
```

**Configure Environment Variables:**
Create a new file named `.env` in the root of your project. This file will store your secret keys. Add your Google AI API key to it like this:

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```
Replace `YOUR_GEMINI_API_KEY` with your actual key.

### 2. Run the Development Servers

This project requires two separate development servers to be running at the same time: one for the Next.js frontend and one for the Genkit AI flows.

**Start the Next.js App:**
In your terminal, run the following command to start the main application server:
```bash
npm run dev
```
This will typically make the application available at `http://localhost:3000`.

**Start the Genkit Flows:**
Open a **second terminal** and run this command to start the Genkit development server, which handles all the AI-powered features:
```bash
npm run genkit:watch
```
This command starts the Genkit tool UI and watches for any changes in your AI flow files.

With both servers running, you can now access the application in your browser and use all of its features.

---

## Project Structure Overview

The project follows a standard Next.js App Router structure.

-   `src/app/`: Contains the main pages of the application.
    -   `page.tsx`: The login page.
    -   `signup/page.tsx`: The user registration page.
    -   `app/page.tsx`: The main application page where the encoding/decoding happens.
    -   `layout.tsx`: The root layout for the application.
    -   `globals.css`: The global stylesheet, including Tailwind CSS directives and CSS variables for the ShadCN UI theme.

-   `src/components/`: Contains all the React components.
    -   `ui/`: Holds the reusable ShadCN UI components (Button, Card, Input, etc.).
    -   `image-cloak.tsx`: The primary interactive component that orchestrates the entire encoding and decoding process.
    -   `logo.tsx`: The SVG logo component.

-   `src/ai/`: Contains all Genkit-related code for AI features.
    -   `genkit.ts`: Initializes and configures the Genkit framework and AI models.
    -   `flows/`: Defines the specific AI-powered workflows.
        -   `image-encoding-advisor.ts`: Analyzes an image and message to provide encoding advice.
        -   `suggest-message-length.ts`: Suggests the maximum character limit for a message based on image size.

-   `src/hooks/`: Contains custom React hooks.
    -   `use-worker.ts`: A reusable hook to manage the lifecycle of Web Workers (creation, message passing, termination).
    -   `use-toast.ts`: A hook for displaying toast notifications.

-   `public/`: Contains static assets that are served directly.
    -   `encode-worker.js`: The Web Worker script that handles the image encoding logic.
    -   `decode-worker.js`: The Web Worker script that handles the image decoding logic.

-   `next.config.ts`: Configuration file for the Next.js framework.
-   `tailwind.config.ts`: Configuration file for Tailwind CSS.
-   `package.json`: Lists the project's dependencies and scripts.