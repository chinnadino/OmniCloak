# ImageCloak: Secure Steganography Tool

**Abstract:** ImageCloak is a modern web application designed for secure steganography, allowing users to embed and extract secret messages hidden within images. Built with a robust tech stack including Next.js, React, and TypeScript, it leverages Web Workers for performant, non-blocking image processing. The application is enhanced with AI-powered features using Google's Genkit and Gemini models to provide users with intelligent suggestions for optimal message encoding. All user activities, such as encoding, decoding, and login attempts, are securely logged to immutable collections in Firebase Firestore, ensuring a tamper-proof audit trail.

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

-   **Backend Framework**: **Genkit** is used to orchestrate calls to the Gemini AI models for all generative AI features, providing a structured way to build, test, and deploy AI flows.

-   **Styling**:
    -   **Tailwind CSS**: A utility-first CSS framework for rapidly building custom designs.
    -   **ShadCN UI**: A collection of beautifully designed, accessible, and reusable UI components built on top of Tailwind CSS and Radix UI.
    -   **Lucide React**: Provides a library of clean and consistent icons.

-   **Form Management**:
    -   **React Hook Form**: Used for building performant and flexible forms.
    -   **Zod**: Provides schema validation for forms, ensuring data integrity.

-   **Generative AI**:
    -   **Google AI (Gemini)**: The underlying large language models that power the AI analysis features in the application.

-   **Asynchronous Operations**:
    -   **Web Workers**: Used to run the heavy image processing logic for encoding and decoding in the background, ensuring the main application thread remains unblocked and the UI stays responsive.

---

## Database

-   **Database**: **Firebase Firestore** is used as the backend NoSQL document database.
-   **Purpose**: While the app's core encoding/decoding functionality can operate without a database, Firestore is crucial for turning the tool into a robust and manageable service. It provides:
    -   **Security Auditing**: Logging failed login attempts helps identify malicious activity like brute-force attacks.
    -   **Usage Analytics**: Tracking successful encodes/decodes offers insights into how users interact with the application.
    -   **Troubleshooting**: A detailed log of user actions is invaluable for debugging user-reported issues.

-   **Data Model**: The application uses separate collections for different types of events to keep the data organized and easy to analyze:
    -   `login_success_events`: Logs all successful user login attempts.
    -   `login_failure_events`: Logs all failed user login attempts (e.g., invalid credentials).
    -   `signup_events`: Logs all user registration attempts, including successes and failures (e.g., email already in use).
    -   `encode_events`: Logs each successful or failed image encoding operation performed by authenticated users.
    -   `decode_events`: Logs each successful or failed image decoding operation performed by authenticated users.
    -   `password_reset_events`: Logs all user requests for a password reset, including successes and failures.
-   **Security**: Access to the database is managed by **Firestore Security Rules**. These rules ensure that authenticated users can write their own encoding/decoding logs, while allowing unauthenticated logging for critical events like failed logins in a secure, structured manner. Timestamps are enforced on the server-side to ensure log integrity.

---
## Limitations & Best Practices

-   **Image Compression**: The steganography method used is sensitive to image compression. Sending the encoded image through messaging apps (like WhatsApp, iMessage, Signal, etc.) will **destroy the hidden message**.
-   **Sharing Encoded Images**: To ensure the message can be decoded, the recipient must receive the **exact, original PNG file**. The best way to share it is as a file attachment in an email or through a file-sharing service like Google Drive or Dropbox.

---

## Project Structure Overview

The project follows a standard Next.js App Router structure.

-   `src/app/`: Contains the main pages of the application.
    -   `page.tsx`: The login page.
    -   `signup/page.tsx`: The user registration page.
    -   `app/page.tsx`: The main application page where the encoding/decoding happens.
    -   `app/profile/page.tsx`: The user profile page.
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
