
# OmniCloak: Secure Steganography and File Encryption Tool

**Abstract:** OmniCloak is a modern web application designed for securely hiding data. It allows users to embed secret messages within images, create self-destructing secret links, hide files inside other files, and conceal secrets invisibly within AI-generated text. Built with a robust tech stack including Next.js, React, and TypeScript, it leverages Web Workers for performant, non-blocking file processing. The application is enhanced with AI-powered features using Google's Genkit and Gemini models to provide users with intelligent suggestions and media generation capabilities. All user authentication activities are securely logged to immutable collections in Firebase Firestore, ensuring a tamper-proof audit trail.

---

## Core Features

- **Secure Login & Signup**: User authentication provides a secure entry point for new and returning users.
- **Interactive Product Tours**: For complex tools, a guided tour automatically highlights key features and steps for first-time users, improving onboarding and usability.
- **Multiple Security Tools**:
  - **Image Cloak**: Embeds a secret message's binary data into an image's pixels. Features AI-powered suggestions and image generation.
  - **QR Cloak**: Hides a secret message inside a QR code that shows a public "decoy" message when scanned.
  - **URL Cloak**: Hides a secret message inside a normal-looking URL using invisible characters.
  - **Dual-Layer Cloak**: Hides two messages in one image: an AI-generated "decoy" and a password-protected secret message, providing plausible deniability.
  - **AI Text Cloak**: Hides a secret message within AI-generated cover text using invisible zero-width characters.
  - **One-Time Secret Link**: Creates a secure, self-destructing link to share a secret. The secret is held in server memory and deleted upon first view.
  - **Image File Bundler**: Hides an entire secret file (e.g., a PDF, document, or another image) inside a cover image.
  - **Video File Bundler**: Hides an entire secret file (e.g., a PDF, document, or another image) inside a cover video.
  - **File Cloak (Video, Audio, Documents)**: Appends an encrypted message to the end of any file (like a video, audio file, or PDF).
  - **Multimodal Cloak**: Splits a single secret message across an image, an audio file, and a video file, bundling them into a `.zip` archive for maximum security.
- **AI-Powered Assistance**:
  - **Ideal Length Suggestion**: For Image Cloak, an AI flow analyzes the uploaded image to suggest an ideal message length.
  - **Decoy Message Generation**: For the Dual-Layer Cloak, an AI model can generate a plausible decoy message.
  - **Cover Text Generation**: For the AI Text Cloak, an AI model generates plausible cover stories in various styles.
  - **Media Generation**: Users can generate source images and audio for the various cloaking tools directly from a text prompt.
- **Privacy First**: With the exception of the One-Time Link tool's temporary in-memory storage, we do not store the user's encoding and decoding activities. We do not log or record any information about the files or the content of the messages you work with. Your activity is your own.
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
- **User Onboarding**: Custom **Interactive Product Tour** system.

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
- `src/components/tour-provider.tsx`: The context provider for the interactive tour.
- `src/ai/`: Contains all Genkit-related code for AI features.
- `src/hooks/`: Contains custom React hooks for managing Web Workers.
- `public/`: Contains static assets, including all Web Worker scripts.

---

## Presentation Guide

For guidance on how to present this project, see [PRESENTATION_GUIDE.md](PRESENTATION_GUIDE.md). It provides a slide-by-slide blueprint, including content points, visual suggestions, and animation tips to help you create a compelling and professional presentation.
