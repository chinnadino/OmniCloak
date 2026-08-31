
# OmniCloak: Project Summary for Resumes

## One-Paragraph Summary
Developed a full-stack, privacy-first web application that makes modern steganography and data concealment techniques accessible and secure. The platform was built with Next.js, React, and TypeScript, and it leverages Web Workers for all client-side file processing to guarantee user privacy. Key features include AI-powered tools using Google Genkit for intelligent media generation and analysis, a diverse suite of steganographic tools (for images, QR codes, URLs, and video), and a secure one-time link generator for ephemeral secret sharing, all supported by Firebase for user authentication and immutable security logging.

---

## One-Line Summary
A full-stack, privacy-first web application that makes modern steganography and data concealment techniques accessible, secure, and user-friendly through a diverse toolkit and AI-powered features.

---

### Bullet Points for Resume

*   **Developed a comprehensive, full-stack steganography platform** using Next.js, React, and TypeScript, enabling users to hide secret messages and files within various media (images, QR codes, URLs, video).
*   **Engineered a critical privacy-first architecture** by leveraging **Web Workers** for all client-side file processing (LSB encoding, file bundling), guaranteeing that user data and secrets never leave their local machine.
*   **Integrated Google Genkit and Gemini AI** to build intelligent features, including AI-powered generation of cover images and text, and a smart capacity suggester to balance payload size against the risk of detection.
*   **Built a diverse suite of security tools**, featuring a flagship **Image Cloak**, a **Dual-Layer Cloak** for plausible deniability, and an innovative **Multimodal Cloak** that splits a secret across three media types for maximum security.
*   **Implemented a secure, server-side One-Time Secret Link generator** for ephemeral data sharing, with secrets stored in-memory on the server and irretrievably deleted after the first view.
*   **Utilized Firebase Authentication for secure user management** and **Firebase Firestore** with restrictive security rules to create a tamper-proof, immutable audit trail for all authentication events.
*   **Constructed a responsive and modern UI** with ShadCN UI and Tailwind CSS, focusing on an intuitive user experience for complex cryptographic and steganographic operations.

---

### Technologies Used

*   **Frontend:** Next.js 15, React 18, TypeScript, Tailwind CSS, ShadCN UI
*   **Backend & AI:** Google Genkit, Google Gemini, Node.js
*   **Database & Auth:** Firebase Firestore, Firebase Authentication
*   **Core Logic:** Web Workers for client-side processing, JavaScript, Crypto-JS (for AES encryption)
