# ImageCloak: Secure Steganography and File Encryption Tool

**Abstract:** ImageCloak is a modern web application designed for securely hiding and encrypting data. It allows users to embed secret messages within images (steganography) or encrypt any file type with a password. Built with a robust tech stack including Next.js, React, and TypeScript, it leverages Web Workers for performant, non-blocking file processing. The application is enhanced with AI-powered features using Google's Genkit and Gemini models to provide users with intelligent suggestions for optimal message encoding. All user authentication activities, such as login and signup attempts, are securely logged to immutable collections in Firebase Firestore, ensuring a tamper-proof audit trail.

---

## Core Features

- **Secure Login & Signup**: User authentication provides a secure entry point for new and returning users.
- **Multiple Security Tools**:
  - **Image Cloak**: Embeds a secret message's binary data into the least significant bits (LSBs) of an image's pixels. The output is a new PNG image that looks identical to the original but contains the hidden data.
  - **File Cloak (Video, Audio, Documents)**: Appends an encrypted message to any file (like a video or PDF). While this may affect file integrity for some media players, it provides a method to bundle a file and a secret message into a single entity.
  - **File Cryptor**: A straightforward tool to encrypt any file with a password, and later decrypt it.
- **AI-Powered Assistance**:
  - For image steganography, an AI-powered flow analyzes the uploaded image to suggest the maximum number of characters that can be hidden without significantly degrading image quality.
  - An AI-powered encoding advisor can provide an analysis of the steganography settings used, offering insights for future use.
- **Privacy First**: We do not store the user's encoding and decoding activities. We do not log or record any information about the files or the content of the messages you work with. Your activity is your own.
- **Responsive UI**: The interface is designed to be intuitive and responsive, with clear loading states and feedback for all operations.
- **Performant Background Processing**: Computationally intensive tasks like encoding and decoding are performed in the background using Web Workers. This prevents the user interface from freezing, even when processing large files.

---

## Technologies & Languages Used

- **Primary Language**: **TypeScript** & **JavaScript**.
- **Frontend Framework**: **Next.js** (with **React**) and the App Router.
- **Backend Framework**: **Genkit** for orchestrating calls to the Gemini AI models.
- **Styling**: **Tailwind CSS**, **ShadCN UI**, and **Lucide React** icons.
- **Form Management**: **React Hook Form** and **Zod** for schema validation.
- **Generative AI**: **Google AI (Gemini)**.
- **Asynchronous Operations**: **Web Workers**.

---

## Database

- **Database**: **Firebase Firestore**.
- **Purpose**: Primarily for security auditing and usage analytics related to user authentication.
  - `login_success_events`
  - `login_failure_events`
  - `signup_events`
- **Security**: Access is managed by **Firestore Security Rules**.

---
## Limitations & Best Practices

- **Image Compression**: For image steganography, sending the encoded image through messaging apps (like WhatsApp, iMessage, Signal, etc.) will **destroy the hidden message**.
- **Sharing Encoded Images**: To ensure the message can be decoded, the recipient must receive the **exact, original PNG file**.
- **File Cloaking Integrity**: The "File Cloak" method (for non-image files) appends data to the end of the file. This may make the file unreadable by some strict media players or applications. The "File Cryptor" tool is recommended for more general-purpose encryption.

---

## Project Structure Overview

- `src/app/`: Contains the main application pages and layouts.
- `src/components/`: Contains all React components, including UI components from ShadCN.
- `src/ai/`: Contains all Genkit-related code for AI features.
- `src/hooks/`: Contains custom React hooks for managing Web Workers.
- `public/`: Contains static assets, including the Web Worker scripts (`encode-worker.js`, `decode-worker.js`).
