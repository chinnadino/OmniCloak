# FileCloak: Secure Steganography and File Encryption Tool

**Abstract:** FileCloak is a modern web application designed for securely hiding data. It allows users to embed secret messages within images (steganography), append encrypted data to various file types, or hide secrets invisibly within AI-generated text. Built with a robust tech stack including Next.js, React, and TypeScript, it leverages Web Workers for performant, non-blocking file processing. The application is enhanced with AI-powered features using Google's Genkit and Gemini models to provide users with intelligent suggestions and media generation capabilities. All user authentication activities, such as login and signup attempts, are securely logged to immutable collections in Firebase Firestore, ensuring a tamper-proof audit trail.

For a complete guide, please see [DOCUMENTATION.md](DOCUMENTATION.md).

---

## Core Features

- **Secure Login & Signup**: User authentication provides a secure entry point for new and returning users.
- **Multiple Security Tools**:
  - **Image Cloak**: Embeds a secret message's binary data into the least significant bits (LSBs) of an image's pixels. The output is a new PNG image that looks identical to the original but contains the hidden data.
  - **Dual-Layer Cloak**: Hides two messages in a single image: a plain-text "decoy" message that is easy to find, and a password-protected secret message that is much harder to find, providing plausible deniability.
  - **AI Text Cloak**: Hides a secret message within AI-generated cover text using invisible zero-width characters. The output is a block of text that can be copied and pasted anywhere, while secretly carrying the hidden message.
  - **File Cloak (Video, Audio, Documents)**: Appends an encrypted message to the end of any file (like a video, audio file, or PDF). While this may affect file integrity for some media players, it provides a method to bundle a file and a secret message into a single entity.
  - **Multimodal Cloak**: Splits a single secret message across an image, an audio file, and a video file, bundling them into a `.zip` archive for maximum security through distribution.
- **AI-Powered Assistance**:
  - **Ideal Length Suggestion**: For Image Cloak, an AI flow analyzes the uploaded image to suggest an ideal message length that balances capacity and discretion.
  - **Cover Text Generation**: For the AI Text Cloak, an AI model generates plausible cover stories in various styles.
  - **Media Generation**: Users can generate source images and audio for the Image Cloak and File Cloak tools directly from a text prompt.
- **Privacy First**: We do not store the user's encoding and decoding activities. We do not log or record any information about the files or the content of the messages you work with. Your activity is your own.
- **Responsive UI**: The interface is designed to be intuitive and responsive, with clear loading states and feedback for all operations.
- **Performant Background Processing**: Computationally intensive tasks like encoding and decoding are performed in the background using Web Workers. This prevents the user interface from freezing, even when processing large files.

---

## Technologies & Languages Used

- **Primary Language**: **TypeScript** & **JavaScript**.
- **Frontend Framework**: **Next.js** (with **React**) and the App Router.
- **UI**: **ShadCN UI** and **Lucide React** icons.
- **Styling**: **Tailwind CSS**.
- **Form Management**: **React Hook Form** and **Zod** for schema validation.
- **Generative AI**: **Google Genkit** with **Google Gemini**.
- **Asynchronous Operations**: **Web Workers**.

---

## Database

- **Database**: **Firebase Firestore**.
- **Purpose**: Primarily for security auditing of user authentication events.
  - `login_success_events`
  - `login_failure_events`
  - `signup_events`
- **Security**: Access is managed by **Firestore Security Rules**.

---
## Limitations & Best Practices

- **Image Compression**: For image steganography, sending the encoded image through messaging apps (like WhatsApp, iMessage, Signal, etc.) will **destroy the hidden message**.
- **Sharing Encoded Images**: To ensure the message can be decoded, the recipient must receive the **exact, original PNG file**.
- **File Cloaking Integrity**: The "File Cloak" method (for non-image files) appends data to the end of the file. This may make the file unreadable by some strict media players or applications.

---

## Project Structure Overview

- `src/app/`: Contains the main application pages and layouts.
- `src/components/`: Contains all React components, including UI components from ShadCN.
- `src/ai/`: Contains all Genkit-related code for AI features.
- `src/hooks/`: Contains custom React hooks for managing Web Workers.
- `public/`: Contains static assets, including all Web Worker scripts.
