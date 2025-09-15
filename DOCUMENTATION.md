
# OmniCloak: The Complete Guide

## Chapter 1: Introduction to OmniCloak

### 1.1 What is OmniCloak?

OmniCloak is a modern, secure, and private web application designed for data concealment. It provides a suite of powerful tools that allow users to hide secret information within various types of files using techniques like steganography, encryption, and AI-powered text generation.

Built for privacy-conscious individuals, journalists, and security professionals, OmniCloak ensures that your sensitive data remains hidden in plain sight. All processing is done locally in your browser, and no information about your files or messages is ever stored on our servers.

### 1.2 Core Principles

- **Privacy First**: We do not log, store, or transmit your files or secret messages. Your activity is your own.
- **Client-Side Processing**: Most encoding and decoding operations are performed directly in your browser using Web Workers. This means your data never leaves your computer, ensuring maximum privacy and performance.
- **Ease of Use**: Despite the complex technology underneath, OmniCloak offers an intuitive, user-friendly interface that makes advanced security accessible to everyone.
- **Modern Tech Stack**: The application is built with a robust and performant technology stack, including Next.js, React, TypeScript, and Google's Genkit for AI features.

---

## Chapter 2: The Cloaking Toolkit - A Detailed Guide

OmniCloak offers a diverse set of tools, each designed for a specific data-hiding scenario.

### 2.1 Image Cloak

- **Purpose**: To hide a secret message within the pixels of an image.
- **How it Works**: This tool uses a classic steganography technique called Least Significant Bit (LSB) encoding. It converts your secret message into binary and embeds it into the least significant bits of the color data (red, green, and blue channels) of each pixel in a source image. The resulting output is a new PNG image that appears visually identical to the original but secretly carries your message.
- **AI Assistance**:
    - **Ideal Length Suggestion**: An AI flow analyzes the source image to suggest an ideal message length, balancing data capacity with the need to remain undetectable.
    - **AI Image Generation**: Users can generate a source image directly from a text prompt.
- **Best For**: Securely sending messages where the existence of a secret must be deniable.
- **Limitation**: The encoded PNG file must be transferred exactly as-is. Sending it through messaging apps (like WhatsApp, iMessage, Signal) or social media will compress the image and **destroy the hidden message**.

### 2.2 QR Cloak

- **Purpose**: To provide plausible deniability by hiding a secret message inside a QR code that displays a different, public-facing message when scanned.
- **How it Works**:
    1.  **Decoy Message**: You provide a public message (like a URL, a simple note, etc.). The tool generates a standard QR code from this message.
    2.  **Secret Message**: Your real secret message is then embedded into the pixels of the generated QR code image using LSB steganography.
- **Result**: The final image is a QR code that works perfectly with any standard QR scanner, revealing only the decoy message. Only a user with the OmniCloak application can upload the image and extract the true, hidden message.
- **Best For**: Scenarios where a QR code is a natural fit, but you want to embed a layer of hidden information that is not immediately obvious.

### 2.3 URL Cloak

- **Purpose**: To hide a secret message inside a functioning URL.
- **How it Works**: This tool uses zero-width characters to embed a secret message at the end of a standard URL.
    1.  You provide a normal, working URL (e.g., `https://www.google.com`).
    2.  You provide a secret message.
    3.  The tool appends your secret message to the end of the URL using invisible characters.
- **Result**: The final string looks like a normal URL and will work correctly if clicked or pasted into a browser. However, the secret message can be extracted by pasting the full string back into the URL Cloak tool.
- **Best For**: Quickly sharing a secret in a place where a URL is expected, like a text message or document.

### 2.4 Dual-Layer Cloak

- **Purpose**: To provide plausible deniability by hiding two messages in a single image.
- **How it Works**: This advanced tool embeds two separate messages into one image:
    1.  **Decoy Message (Layer 1)**: A plain-text message embedded using a simple LSB technique. This message is easy to find and is intended to be discovered by an adversary.
    2.  **Secret Message (Layer 2)**: A password-protected, encrypted message embedded using a more complex LSB technique. This is the true secret.
- **AI Assistance**: Users can optionally use an AI flow to generate a plausible decoy message from a simple prompt (e.g., "a casual meeting reminder"), making the decoy more convincing.
- **Best For**: High-stakes scenarios where you might be forced to reveal a hidden message. You can reveal the decoy message while keeping the real secret safe.

### 2.5 AI Text Cloak

- **Purpose**: To hide a secret message inside a block of seemingly normal, AI-generated text.
- **How it Works**: This tool uses a clever technique involving zero-width characters.
    1.  You provide a secret message and choose a style for a "cover story" (e.g., "Shopping List," "Business Email").
    2.  An AI model generates a plausible cover text in the selected style.
    3.  Your secret message is converted to binary and then embedded into the cover text using invisible zero-width characters.
    4.  The final text can be copied and pasted anywhere (emails, documents, websites) and will look completely normal, but it secretly carries your hidden data.
- **Best For**: Hiding secrets in plain sight within text-based communication channels.

### 2.6 One-Time Secret Link

- **Purpose**: To create a secure, self-destructing link for sharing a secret message.
- **How it Works**:
    1. You provide a secret message.
    2. The tool stores the message in a temporary, in-memory location on the server.
    3. It generates a unique, single-use URL.
- **Result**: When the recipient opens the link, the message is displayed, and the corresponding data is instantly deleted from the server's memory. This ensures the secret can only be viewed once.
- **Limitation**: As this feature relies on server memory, the secret will be lost if the server restarts. This makes it suitable for quick, short-term sharing but not for long-term storage. In a multi-server production environment, it may not function reliably.
- **Best For**: Sharing sensitive information like passwords, API keys, or private notes without leaving a permanent record, with the understanding of its temporary nature.

### 2.7 Image File Bundler

- **Purpose**: To hide an entire file (e.g., a PDF, document, or another image) inside a cover image.
- **How it Works**: This tool embeds the binary data of a secret file into the pixels of a cover image. It creates a special header inside the image data that stores the original filename and file type. When decoding, it reads this header to reconstruct and download the original secret file. The output is a single PNG image that looks normal but contains the hidden file.
- **Best For**: Covertly transporting files of any type, where the existence of the file itself needs to be concealed.

### 2.8 Video File Bundler

- **Purpose**: To hide an entire file (e.g., a PDF, document, or another image) inside a cover video file.
- **How it Works**: This tool embeds the binary data of a secret file into a cover video. The output is a single MP4 video file that plays normally but contains the hidden file.
- **Best For**: Covertly transporting files of any type, using a video as the cover medium.
- **Limitation**: This is a proof-of-concept. It appends data to the video file rather than embedding it in the pixels, which is a very complex process. As such, the resulting video may be slightly larger than expected.

### 2.9 File Cloak (Video, Audio, & Documents)

- **Purpose**: To attach an encrypted secret message to the end of any file.
- **How it Works**: This tool takes your secret message, encrypts it with an optional password, and simply appends the resulting data to the end of a source file (like an MP4 video, MP3 audio file, or PDF document).
- **AI Assistance**: For the Audio cloak tool, users can generate the source media directly from a text prompt using AI.
- **Best For**: Bundling a file and a secret message together into a single entity.
- **Limitation**: Appending data may corrupt some files or make them unreadable by strict media players or applications. Use with caution.

### 2.10 Multimodal Cloak

- **Purpose**: To achieve maximum security by splitting a single secret message across three different files.
- **How it Works**:
    1.  You provide an image, an audio file, and a video file.
    2.  Your secret message is split into three parts.
    3.  Each part is independently hidden within one of the three files using the appropriate cloaking technique.
    4.  The three resulting files are bundled together into a single `.zip` archive for easy transport.
- **Best For**: Situations requiring the highest level of security through distribution. An adversary would need to acquire all three files and know the correct password to reconstruct the original secret.

---

## Chapter 3: Technology & Architecture

### 3.1 Frontend

- **Framework**: **Next.js 15** with the App Router.
- **Language**: **TypeScript**.
- **UI Library**: **React 18** with **ShadCN UI** components.
- **Styling**: **Tailwind CSS**.
- **Form Management**: **React Hook Form** with **Zod** for schema validation.
- **User Onboarding**: A custom-built **Interactive Product Tour** system guides new users through complex tools. It uses React Context for state management and browser `localStorage` to remember which tours a user has already completed.

### 3.2 Asynchronous Processing

- **Web Workers**: All computationally intensive tasks (encoding, decoding, encryption) are offloaded from the main UI thread to background Web Workers. This is crucial for performance, ensuring the app remains responsive even when processing large files. The app maintains a pool of dedicated workers for each specific cloaking task.

### 3.3 Generative AI

- **Framework**: **Google Genkit**. Genkit is used to define and orchestrate all interactions with the AI models.
- **AI Model**: **Google Gemini**. The Gemini family of models powers all generative features:
    - **Ideal Length Suggestion (`image-cloak`)**: Gemini analyzes an image's complexity to recommend a safe message size.
    - **Decoy Message Generation (`dual-layer-cloak`)**: Gemini generates plausible decoy messages from a user prompt.
    - **Cover Text Generation (`text-cloak`)**: Gemini generates plausible cover stories for hiding text.
    - **AI Image & Audio Generation**: The Image Cloak and Audio Cloak tools allow users to generate source media directly from a text prompt using Gemini models.

### 3.4 Project Structure

- `src/app/`: Contains the main application pages, layouts, and routing logic for the Next.js App Router.
- `src/components/`: Home to all React components, including the primary UI for each cloaking tool and the ShadCN UI library components.
- `src/components/tour-provider.tsx`: The React Context provider for the interactive tour system.
- `src/components/tour-step.tsx`: The component used to wrap UI elements and display tour popovers.
- `src/ai/`: All Genkit flows and AI-related server-side logic are defined here.
- `src/hooks/`: Contains custom React hooks, most notably the `useWorker` hook that provides a clean interface for interacting with the Web Workers from the UI components.
- `public/`: Contains static assets, including all Web Worker JavaScript files.

---

## Chapter 4: Security & Privacy

### 4.1 Data Handling

OmniCloak is a **zero-knowledge** application.
- **No Server-Side Storage**: Your files, secret messages, and passwords are never sent to, processed by, or stored on our servers in any permanent way. Most operations happen entirely in your browser.
- **One-Time Link Exception**: The One-Time Secret Link tool is a partial exception. It stores the secret in the server's memory temporarily. This data is deleted immediately after it is viewed for the first time or if the server restarts. It is not written to a database.

### 4.2 User Authentication

- **Firebase Authentication**: User signup and login are managed by Firebase.
- **Security Auditing**: For security purposes only, user authentication events (successful logins, failed logins, signups) are logged to a secure, immutable collection in Firebase Firestore. This audit trail does **not** contain any information about your cloaking activities.
  - **Database**: **Firebase Firestore**
  - **Collections Used**: `login_success_events`, `login_failure_events`, `signup_events`.
  - **Security**: Access to these collections is restricted by Firestore Security Rules to prevent tampering or unauthorized access.

### 4.3 Best Practices for Users

- **Use Strong Passwords**: When a password option is available, always use a strong, unique password to protect your secret message.
- **Transfer Files Securely**: For Image Cloak, the output PNG file must be transferred without modification. Use direct file transfer methods like USB drives, secure email attachments, or dedicated file-sharing services. **Do not use messaging apps or social media**, as their compression will destroy the hidden data.
- **Understand File Cloak Limitations**: Be aware that appending data to media files (videos, audio) may make them unreadable on some devices. Test accordingly.

