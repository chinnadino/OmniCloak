# OmniCloak: Presentation Guide

This document provides a slide-by-slide blueprint for your project presentation. You can copy and paste the content for each slide directly into your presentation software (like PowerPoint, Google Slides, etc.).

---

### **Slide 1: Title Slide**

*   **(Center Top of Slide)**
    *   **Project Title (Large Font):** OMNICLOAK: A MODERN STEGANOGRAPHY APPLICATION

*   **(Center of Slide)**
    *   **Your Logo/Project Logo:** (Place the OmniCloak logo or your university/department logo here)

*   **(Bottom Left of Slide)**
    *   **Header:** Under the Guidance:
    *   **Guide's Name:** P. Kishore Das

*   **(Bottom Right of Slide)**
    *   **Header:** Presented By:
    *   **Team Members (List):**
        *   N. CHINNA (23296-CM-074)
        *   P. GLORY (23296-CM-094)
        *   P. NITHYA SRI (23296-CM-076)
        *   P. B. SWAROOPA (23296-CM-081)
        *   N. TEJASWINI (23296-CM-129)
        *   P. PRAVEEN (23296-CM-088)

*   **Animation Tip:** Use a simple, professional "Fade In" or "Appear" animation for a clean opening.

---

### **Slide 2: Abstract / Project Overview**

*   **Title:** What is OmniCloak?
*   **Key Points:**
    *   In an age of mass surveillance, standard encryption isn't enough—the act of sending an encrypted file can attract suspicion.
    *   OmniCloak is a modern, privacy-first web application that makes steganography (hiding data in plain sight) accessible to everyone.
    *   It offers a diverse toolkit for hiding secret messages and files within innocuous cover media like images, QR codes, and even plain text.
    *   **Crucial Feature:** All processing is done on the client-side using Web Workers, meaning your sensitive files and secrets **never** leave your computer.
*   **Animation Tip:** Have each bullet point appear one by one ("Fly In from Left" or "Appear") as you speak to it. This keeps the audience focused on what you're saying.

---

### **Slide 3: The Problem We're Solving**

*   **Title:** Why is This Necessary?
*   **Problem:**
    *   Journalists, activists, and privacy-conscious citizens need to communicate without revealing that a secret communication is even happening.
    *   Cryptography protects the *content* of a message, but steganography protects the *existence* of it.
*   **Motivation:**
    *   Existing tools are often outdated, difficult to use (command-line only), or pose privacy risks by requiring server uploads.
    *   OmniCloak bridges this gap with a user-friendly, secure, and modern web-based solution.
*   **Visual Aid:**
    *   `[Optional: Add a simple diagram showing a normal email vs. an encrypted email (looks suspicious) vs. a steganographic image (looks normal)]`

---

### **Slide 4: Key Concepts: Steganography vs. Cryptography**

*   **Title:** Steganography vs. Cryptography
*   **Cryptography (Scrambling Data):**
    *   Protects the *content* of a message.
    *   An observer knows a message was sent, but can't read it.
    *   *Analogy: A locked box.*
*   **Steganography (Hiding Data):**
    *   Protects the *existence* of a message.
    *   An observer is unaware that any secret message was sent at all.
    *   *Analogy: A secret compartment in a book.*
*   **OmniCloak's Power:** Combines both for maximum security.
*   **Animation Tip:** Use a "Split" or "Wipe" animation to reveal the two concepts side-by-side, emphasizing their differences.

---

### **Slide 5: The OmniCloak Toolkit: A High-Level View**

*   **Title:** The OmniCloak Toolkit
*   **(This is a great place for visuals!)**
*   **Layout:** A grid layout of the tool cards from your dashboard.
*   **Visuals & Text (for each feature):**
    *   **Image Cloak:** `[Icon]` Hide a message by subtly altering an image's pixels.
    *   **QR & URL Cloak:** `[Icon]` Embed data invisibly within a QR code or hyperlink.
    *   **Dual-Layer Cloak:** `[Icon]` Provide plausible deniability with a decoy message and a real, hidden secret.
    *   **AI Text Cloak:** `[Icon]` Use AI to generate a cover story and hide your secret within it.
    *   **File Bundlers:** `[Icon]` Hide an entire file (like a PDF or ZIP) inside a cover image or video.
    *   **One-Time Secret Link:** `[Icon]` Create a secure, self-destructing link to share a secret message.
*   **Visual:** `[Screenshot of the main tool selection dashboard]`
*   **Animation Tip:** Have each feature (icon and text together) fade in or fly in as a block. This makes the slide feel dynamic and organized.

---

### **Slide 6: How It Works: Privacy-First Architecture**

*   **Title:** How It Works: Privacy-First Architecture
*   **(This slide explains the core architecture of the whole app.)**
*   **Visual Aid:** `[A simple diagram. Box 1: "Your Computer (Browser)" containing "UI" and "Web Worker (Encoding/Decoding)". Box 2: "Server". An arrow shows that only non-sensitive requests like AI generation go to the server, while all file processing stays inside the "Your Computer" box.]`
*   **Step 1: You Provide the Data**
    *   The user selects a tool and provides their cover file and secret message directly in the browser.
*   **Step 2: Secure Local Processing**
    *   All computationally intensive work happens **on your device** inside a Web Worker.
    *   This means your secret files and messages **never leave your computer**.
*   **Step 3: Download the Result**
    *   The final, cloaked file is provided back to you for download. The server never sees the output.
*   **Animation Tip:** Animate the steps appearing one by one. As each step appears, highlight the corresponding part of your diagram.

---

### **Slide 7: Core Technology: LSB & Zero-Width Characters**

*   **Title:** Core Technology Under the Hood
*   **Least Significant Bit (LSB) Encoding:**
    *   Used in **Image Cloak** and **QR Cloak**.
    *   **How it works:** Each pixel has color values (Red, Green, Blue). We slightly alter the *least important* bit of these values to store a piece of our secret.
    *   **Result:** The change is so small that it's invisible to the human eye, but our program can read it back.
    *   `[Visual: A diagram showing a pixel's binary value changing slightly, e.g., 1101011**0** -> 1101011**1**]`
*   **Zero-Width Characters:**
    *   Used in **AI Text Cloak** and **URL Cloak**.
    *   **How it works:** These are invisible characters that don't take up any space. We can insert them between the real characters of a text or URL.
    *   **Result:** We can represent our secret message's binary code using different invisible characters. The text looks normal, but contains hidden data.
    *   `[Visual: "H" <ZWSP> "e" <ZWSP> "l" <ZWSP> "l" <ZWSP> "o"]`

---

### **Slide 8: In-Depth Look: Image Cloak**

*   **Title:** In-Depth Look: Image Cloak
*   **Purpose:** Walk through the app's flagship steganography tool.
*   **Step 1: Upload or Generate**
    *   `[Screenshot of the Image Cloak UI with an image loaded]`
    *   User uploads an image or generates one using AI from a text prompt.
*   **Step 2: Write Secret & Set Password**
    *   `[Screenshot focusing on the message and password text areas]`
    *   The user writes their secret. The app's AI suggests a "safe" message length to avoid detection. An optional password adds AES encryption.
*   **Step 3: Encode & Download**
    *   `[Screenshot showing the final "Download PNG" button]`
    *   The browser's Web Worker encodes the message into a new image using LSB, which the user downloads. The data never leaves the client.

---

### **Slide 9: In-Depth Look: Multimodal Cloak**

*   **Title:** In-Depth Look: Multimodal Cloak
*   **Purpose:** Showcase the most complex and secure tool, combining multiple techniques.
*   **Step 1: Provide Multiple Files & Secret**
    *   `[Screenshot of the Multimodal Cloak UI showing the three upload areas]`
    *   User uploads three different types of media: an **image**, an **audio file**, and a **video file**.
*   **Step 2: Split & Cloak**
    *   The tool automatically splits the secret message into three parts.
    *   It then hides each part in a different file using the appropriate method (LSB for image, file-appending for audio/video). An optional password encrypts all parts.
*   **Step 3: Bundle & Download**
    *   `[Screenshot showing the final "Download ZIP" button]`
    *   All three cloaked files are bundled into a single `.zip` archive for easy and secure transport. To decode, the recipient must have all three files and the correct password.

---

### **Slide 10: In-Depth Look: Dual-Layer Cloak**

*   **Title:** In-Depth Look: Dual-Layer Cloak
*   **Purpose:** Explain the concept of plausible deniability.
*   **Step 1: Create Two Messages**
    *   `[Screenshot of the Dual-Layer Cloak UI]`
    *   User provides a simple, unencrypted "Decoy Message" (which can be AI-generated).
    *   User then provides the "Secret Message," which is protected by a password.
*   **Step 2: The Two Layers**
    *   The decoy message is hidden in a way that is easy to find.
    *   The password-protected secret is hidden more deeply.
*   **Step 3: Plausible Deniability**
    *   If forced to reveal a secret, the user can give up the decoy message. An observer will think they have found everything, while the real secret remains hidden and secure.

---

### **Slide 11: In-Depth Look: Image File Bundler**

*   **Title:** In-Depth Look: Image File Bundler
*   **Purpose:** Show how to hide more than just text.
*   **Step 1: Select Cover and Secret**
    *   `[Screenshot of the Image File Bundler UI]`
    *   User uploads a **Cover Image** (e.g., a PNG).
    *   User uploads a **Secret File** (e.g., a PDF document, a ZIP archive, or even another image).
*   **Step 2: Bundle the Files**
    *   The tool hides the entire secret file's binary data inside the cover image's pixel data.
*   **Step 3: A Single File to Share**
    *   The output is a single PNG file that looks and acts like a normal image. Only OmniCloak can open it to extract the original hidden file.

---

### **Slide 12: In-Depth Look: One-Time Secret Link**

*   **Title:** In-Depth Look: One-Time Secret Link
*   **Purpose:** Showcase a server-side utility tool for ephemeral sharing.
*   **Step 1: User Creates Secret**
    *   `[Screenshot of the One-Time Link UI showing the textarea and "Create" button]`
    *   User types their secret message and clicks "Create Secure Link".
*   **Step 2: Server Generates Link**
    *   The secret is temporarily stored in the server's memory (RAM), not a database. A unique, secure URL is generated.
    *   `[Screenshot showing the generated link]`
*   **Step 3: Recipient Views & Destroys**
    *   The recipient opens the link. The secret is retrieved from memory and displayed.
    *   The secret is **immediately and permanently deleted** from the server. Any future visits to the link will show an error.
    *   `[Screenshot of the "View Secret" page]`

---

### **Slide 13: System Architecture**

*   **Title:** System Architecture
*   **Visual:** `[Insert a simple, high-level architecture diagram showing the four main components: Frontend UI, Web Workers, AI Backend, and Firebase]`
*   **Key Components (animate them appearing on the diagram):**
    1.  **Client-Centric Model:** All heavy lifting happens in the user's browser.
    2.  **Frontend UI (Next.js/React):** Manages what the user sees and interacts with.
    3.  **Web Workers (In-Browser):** The core of our privacy model. All encoding/decoding happens here, so **no data is sent to a server**.
    4.  **AI Backend (Google Genkit):** Securely communicates with Google's Gemini models for AI features.
    5.  **Firebase:** Handles secure user authentication and immutable logging.

---

### **Slide 14: Technology Stack**

*   **Title:** Built With Modern Tools
*   **(Use logos for each technology for a visually appealing slide)**
*   **Frontend:** Next.js 15, React 18, TypeScript
*   **UI/Styling:** ShadCN UI & Tailwind CSS
*   **Asynchronous Processing:** Web Workers
*   **Generative AI:** Google Genkit & Gemini
*   **Authentication & Logging:** Firebase (Auth & Firestore)

---

### **Slide 15: User Authentication & Immutable Logging**

*   **Title:** Secure Authentication & Auditing
*   **Visual:** `[A simple flowchart showing: User Signs Up -> Firebase Auth -> Verification Email -> Login -> Success/Failure Event -> Logged to Firestore]`
*   **User Flow:**
    *   Users sign up and verify their email via **Firebase Authentication**, a secure and managed service.
*   **Immutable Logging:**
    *   Every authentication event (signup, login success, login failure) is logged to a secure, **immutable** collection in **Firebase Firestore**.
    *   Firestore Security Rules are configured to prevent these logs from being modified by anyone, creating a tamper-proof audit trail for system security.

---

### **Slide 16: Security & Privacy**

*   **Title:** How We Protect You
*   **Key Points:**
    *   **Client-Side Sovereignty:** Your files and secrets never leave your machine for encoding/decoding. This is our most important privacy promise.
    *   **No Data at Rest:** The application does not store your content (except for the ephemeral One-Time Link).
    *   **Strong Encryption:** Built-in AES encryption for password-protected messages provides a second layer of security.
    *   **Secure Authentication:** User management is handled by the industry-standard Firebase Authentication.

---

### **Slide 17: Limitations & Future Scope**

*   **Title:** Current Trade-Offs and What's Next
*   **Limitations:**
    *   **LSB Fragility:** Image steganography is sensitive to compression. Sending a cloaked image via social media will destroy the hidden message.
    *   **File Size:** Appending files (in the File Cloak tools) increases file size, which can be noticeable.
*   **Future Scope:**
    *   Implement more robust steganographic algorithms (e.g., Transform Domain).
    *   Develop "true" video steganography that alters the video stream itself.
    *   Create dedicated mobile applications for better device integration.
    *   Enhance AI capabilities for automatic media selection and analysis.
*   **Animation Tip:** Reveal the "Limitations" first, then reveal the "Future Scope" to end the slide on a positive, forward-looking note.

---

### **Slide 18: Conclusion & Q&A**

*   **Title:** Thank You
*   **Summary:**
    *   OmniCloak successfully provides a modern, user-friendly, and privacy-focused steganography suite.
    *   It empowers users to protect not just the content of their data, but the very existence of their communications.
    *   By combining a privacy-first architecture with cutting-edge AI and a polished user experience, OmniCloak makes advanced data concealment accessible to everyone.
*   **Final Visual:** `[Show a single, powerful screenshot of the OmniCloak dashboard]`
*   **Questions?**
*   **(Leave this slide up while you answer questions from the audience.)**
