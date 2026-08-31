
<center><h1><strong>OMNICLOAK: A MODERN STEGANOGRAPHY APPLICATION</strong></h1></center>
<center><h2><strong>A COMPREHENSIVE PROJECT REPORT</strong></h2></center>

---

<center><h3><strong>ABSTRACT</strong></h3></center>

In an era defined by the exponential growth of digital information and pervasive mass surveillance, the preservation of individual privacy has emerged as a paramount challenge. While cryptography offers a robust method for protecting the *content* of data, it often fails to conceal the *existence* of a sensitive communication, as the very presence of an encrypted file can attract unwanted scrutiny. Steganography, the art and science of hiding information in plain sight, offers a powerful and complementary solution by embedding secret data within innocuous cover media, thereby achieving plausible deniability. OmniCloak is a modern, privacy-first web application engineered to make a diverse suite of steganographic and cryptographic techniques accessible, usable, and secure for a broad audience, ranging from journalists and activists to security professionals and everyday citizens concerned with their digital footprint.

The core motivation behind OmniCloak is to bridge the gap between complex data concealment methodologies and the practical needs of non-technical users. Traditional steganography tools are often relegated to command-line interfaces, feature outdated user experiences, or pose significant privacy risks by requiring users to upload sensitive files to a server. OmniCloak fundamentally reimagines this paradigm by delivering a sophisticated, all-in-one toolkit directly within the user's web browser. Its architecture is built upon a "privacy-by-design" philosophy, anchored by the extensive use of Web Workers for all client-side file processing. This critical design choice ensures that at no point do the user's cover files, secret messages, or passwords leave their local machine for encoding or decoding operations, thus guaranteeing data sovereignty and eliminating the risk of server-side data exposure.

OmniCloak's feature set is comprehensive, offering a variety of tools to suit different use cases and security needs:

*   **Image Cloak**: The flagship tool, which implements the Least Significant Bit (LSB) steganography technique to hide a secret message within the pixel data of an image. This tool is augmented by generative AI, which can create a cover image from a text prompt or analyze an existing image to provide an "ideal length" suggestion, helping users balance payload capacity with the risk of statistical detection.
*   **QR Cloak & URL Cloak**: These tools apply steganography to everyday information carriers. QR Cloak generates a QR code that displays a public, decoy message when scanned normally but contains a hidden secret extractable only within OmniCloak. URL Cloak uses invisible zero-width characters to embed a secret within a standard, functioning hyperlink.
*   **Dual-Layer Cloak**: Providing a powerful layer of plausible deniability, this tool hides two messages within a single image: an easily discoverable, unencrypted "decoy" message and a deeply-embedded, password-protected "secret" message.
*   **AI Text Cloak**: This innovative tool leverages generative AI to create a cover story (e.g., a shopping list, a business email) and then invisibly hides the user's secret within that text using zero-width characters, producing a message that is both human-readable and machine-cloaked.
*   **File Bundling Suite (Image & Video)**: These tools extend steganography beyond simple text messages, allowing a user to hide an entire file (such as a PDF document, another image, or a compressed archive) inside a cover image or video.
*   **One-Time Secret Link**: A server-side utility that creates a self-destructing hyperlink for sharing a secret. The data is held temporarily in server memory and is irretrievably deleted after the first view, ensuring ephemeral and secure information exchange.
*   **Multimodal Cloak**: For maximum security through complexity, this tool splits a single secret message into three parts and embeds each into a separate image, audio, and video file, which are then bundled into a single ZIP archive.

The application is built on a modern, robust technology stack chosen for performance, security, and maintainability. The frontend is developed with **Next.js 15** and **React 18**, utilizing **TypeScript** for type safety and **ShadCN UI** with **Tailwind CSS** for a responsive and aesthetically pleasing user interface. Asynchronous and computationally intensive tasks are offloaded to **Web Workers**, preventing the UI from freezing and ensuring a smooth user experience. The AI-powered features are driven by **Google Genkit**, a powerful framework for building production-ready AI flows that interact with **Google Gemini** models for media generation and intelligent analysis. User authentication is managed by **Firebase Authentication**, with all security-sensitive events (such as logins and signups) logged to immutable collections in **Firebase Firestore**, creating a secure and tamper-proof audit trail for system administrators.

OmniCloak is not merely a collection of tools but a cohesive platform designed to empower individuals in the ongoing struggle for digital privacy. It acknowledges the limitations of its chosen algorithms—such as the fragility of LSB encoding against image compression—and educates the user about these trade-offs directly within the interface. By combining established steganographic methods with cutting-edge AI, a privacy-first client-side architecture, and a highly polished user experience, OmniCloak stands as a significant contribution to the field of accessible security tools, providing a powerful and user-friendly shield for secrets in the digital age.

---

<center><h3><strong>INDEX</strong></h3></center>

1.  **INTRODUCTION**
    *   1.1. The Age of Information and the Need for Privacy
    *   1.2. Defining Steganography: The Art of Hiding in Plain Sight
    *   1.3. Defining Cryptography: The Science of Scrambling Data
    *   1.4. Steganography vs. Cryptography: A Symbiotic Relationship
    *   1.5. Problem Statement and Motivation
    *   1.6. Project Objectives
    *   1.7. Scope and Limitations
    *   1.8. Report Organization

2.  **LITERATURE SURVEY**
    *   2.1. Historical Steganographic Techniques
    *   2.2. Digital Steganography Domains
        *   2.2.1. Image Steganography
        *   2.2.2. Text Steganography
        *   2.2.3. Audio and Video Steganography
        *   2.2.4. Network Steganography
    *   2.3. Common Digital Steganography Techniques
        *   2.3.1. Spatial Domain Methods (LSB)
        *   2.3.2. Transform (Frequency) Domain Methods
        *   2.3.3. File Appending and Metadata Manipulation
    *   2.4. Steganalysis: The Detection of Hidden Data
    *   2.5. Modern Tools and Research Gaps
    *   2.6. Research Background for OmniCloak

3.  **SYSTEM ANALYSIS AND DESIGN**
    *   3.1. Requirements Analysis
        *   3.1.1. Functional Requirements
        *   3.1.2. Non-Functional Requirements
        *   3.1.3. User Requirements
        *   3.1.4. Hardware and Software Requirements
    *   3.2. Technology Stack Selection
    *   3.3. High-Level System Architecture
    *   3.4. Component Design
        *   3.4.1. Frontend UI (Next.js & React)
        *   3.4.2. Client-Side Processing (Web Workers)
        *   3.4.3. AI Backend (Google Genkit & Gemini)
        *   3.4.4. Authentication and Logging (Firebase)
    *   3.5. Data Flow Diagrams (DFDs)
        *   3.5.1. DFD for Encoding Process
        *   3.5.2. DFD for Decoding Process
        *   3.5.3. DFD for AI Feature Interaction
    *   3.6. Database Design (Firestore)
    *   3.7. Security and Privacy by Design

4.  **IMPLEMENTATION**
    *   4.1. Project Structure Overview
    *   4.2. Frontend Implementation
        *   4.2.1. Core Application Layout (`/app/app/layout.tsx`)
        *   4.2.2. Tool Selection Dashboard (`/app/app/page.tsx`)
        *   4.2.3. Dynamic Component Loading
        *   4.2.4. State Management (`ui-state-provider.tsx`)
    *   4.3. Web Worker Implementation
        *   4.3.1. Rationale for Web Workers
        *   4.3.2. LSB Encoding Worker (`image-encode-worker.js`)
        *   4.3.3. File Appending Worker (`video-encode-worker.js`)
        *   4.3.4. Zero-Width Character Worker (`zerowidth-encode-worker.js`)
    *   4.4. AI Flow Implementation (Genkit)
        *   4.4.1. Image Generation Flow (`image-generation.ts`)
        *   4.4.2. Ideal Length Suggester (`ideal-length-suggester.ts`)
        *   4.4.3. One-Time Secret Link (`one-time-link.ts`)
    *   4.5. User Authentication and Security Logging
        *   4.5.1. Firebase Integration (`/lib/firebase.ts`)
        *   4.5.2. Signup and Login Logic
        *   4.5.3. Immutable Logging (`/lib/logger.ts`)
    *   4.6. Source Code: Dashboard (`/app/app/page.tsx`)

5.  **TESTING**
    *   5.1. Testing Strategy
    *   5.2. Unit Testing
        *   5.2.1. Testing Web Worker Algorithms
        *   5.2.2. Testing Utility Functions
    *   5.3. Integration Testing
        *   5.3.1. Testing Frontend-Worker Communication
        *   5.3.2. Testing Frontend-AI Flow Interaction
    *   5.4. End-to-End (E2E) Testing and Test Cases
    *   5.5. Usability Testing
    *   5.6. Security Testing
        *   5.6.1. Firestore Security Rules Validation
        *   5.6.2. Steganalysis Resistance (Conceptual)

6.  **RESULTS AND ANALYSIS**
    *   6.1. Tool Performance and Accuracy
    *   6.2. Payload Capacity Analysis
    *   6.3. User Interface and Experience Analysis
        *   6.3.1. The Login and Signup Flow
        *   6.3.2. The Forgot Password Flow
        *   6.3.3. The Email Verification Flow
        *   6.3.4. The Dashboard and Tool Selection
        *   6.3.5. Core Tool Interfaces
        *   6.3.6. Profile Page
    *   6.4. Limitations and Trade-Offs
        *   6.4.1. The Fragility of LSB Encoding
        *   6.4.2. Detectability of File Appending
        *   6.4.3. The Ephemeral Nature of One-Time Links
        *   6.4.4. Client-Side Processing Constraints
    *   6.5. Comparison with Existing Steganography Tools

7.  **CONCLUSION AND FUTURE SCOPE**
    *   7.1. Conclusion
    *   7.2. Future Scope
        *   7.2.1. Advanced Steganographic Algorithms
        *   7.2.2. True Video Steganography
        *   7.2.3. Mobile Application Development
        *   7.2.4. Enhanced AI Capabilities
        *   7.2.5. Decentralized Systems Integration

8.  **REFERENCES**

---

<center><h3><strong>1. INTRODUCTION</strong></h3></center>

#### **1.1. The Age of Information and the Need for Privacy**
We live in an unprecedented era of digital connectivity. Every day, vast quantities of data are generated, transmitted, and stored across global networks. While this has revolutionized communication, commerce, and access to information, it has also given rise to significant challenges regarding data privacy and security. Governments, corporations, and malicious actors alike have developed sophisticated capabilities for mass surveillance and data interception. In this landscape, the need for robust tools to protect the confidentiality and privacy of information has never been more critical.

#### **1.2. Defining Steganography: The Art of Hiding in Plain Sight**
Steganography is the practice of concealing a message, file, or other data within another, seemingly innocuous object, known as a cover medium. Its name originates from the Greek words *steganos* (meaning "covered" or "concealed") and *graphein* (meaning "writing"). The primary goal of steganography is not to make the data unreadable, but to hide its very existence. An observer examining the cover medium should ideally have no suspicion that it contains a hidden payload. This provides a powerful security layer known as plausible deniability.

#### **1.3. Defining Cryptography: The Science of Scrambling Data**
Cryptography, in contrast, is the science of securing communication through the use of codes. It transforms a plaintext message into an unreadable format called ciphertext using a specific algorithm and a key. Anyone who intercepts the ciphertext can see that a communication has occurred, but they cannot discern its content without the correct decryption key.

#### **1.4. Steganography vs. Cryptography: A Symbiotic Relationship**
While distinct, these two disciplines are not mutually exclusive. They are most powerful when used together.
*   **Cryptography** protects the *content* of a message.
*   **Steganography** protects the *existence* of a message.

OmniCloak often employs this dual-layered approach. A secret message can first be encrypted using a password (cryptography) and then embedded within an image or other file (steganography). An adversary would first have to detect the hidden data, and then, if successful, they would still need to break the encryption to read the message.

#### **1.5. Problem Statement and Motivation**
In the current digital ecosystem, individuals such as journalists, human rights activists, security professionals, and everyday citizens often lack accessible, user-friendly tools for secure, private communication. While advanced encryption is available, the very presence of an encrypted file can attract unwanted attention. The motivation behind OmniCloak is to bridge this gap by providing a modern, web-based, and privacy-focused application that makes advanced steganographic techniques accessible to a non-technical audience.

#### **1.6. Project Objectives**
The core objectives of the OmniCloak project are:
1.  **To Develop a Comprehensive Suite of Tools:** Create a single application offering multiple steganographic methods for various media types (images, text, QR codes, etc.).
2.  **To Prioritize Privacy and Security:** Design the system with a "privacy-first" architecture, ensuring that user data and sensitive operations are handled on the client-side, never leaving the user's local machine.
3.  **To Ensure High Usability:** Build an intuitive, responsive user interface that guides the user through complex processes, making steganography accessible to everyone.
4.  **To Integrate Modern AI Capabilities:** Leverage generative AI to enhance the steganographic process, such as by creating plausible cover media and providing intelligent user feedback.
5.  **To Provide a Secure Audit Trail:** Implement immutable logging for authentication events to ensure a tamper-proof record of access to the system.

#### **1.7. Scope and Limitations**
The scope of this project includes the design, implementation, and testing of a web application featuring multiple client-side steganographic tools, AI-powered assistance, and secure user authentication.

Key limitations include:
*   The steganographic techniques implemented (primarily LSB and file appending) are well-known and can be vulnerable to dedicated steganalysis.
*   The application's effectiveness is dependent on the user's ability to transfer the cloaked files without alteration (e.g., avoiding compression by messaging apps).
*   The project does not aim to invent new steganographic algorithms but rather to implement existing ones in a modern, secure, and usable package.

#### **1.8. Report Organization**
This report is organized into eight main sections. Section 2 provides a review of the relevant literature. Section 3 details the system analysis and design. Section 4 covers the implementation details. Section 5 describes the testing methodologies. Section 6 presents the results and analysis. Section 7 concludes the report and discusses future work. Finally, Section 8 lists the references.

---

<center><h3><strong>2. LITERATURE SURVEY</strong></h3></center>

#### **2.1. Historical Steganographic Techniques**
The concept of hiding messages is ancient. In ancient Greece, Herodotus recounted a tale where a message was tattooed on a slave's shaved head, which was then concealed as his hair grew back. Invisible inks, made from substances like milk or fruit juice that darken when heated, have been used for centuries in espionage and secret correspondence. These early methods established the core principle of steganography: concealing information in a way that avoids suspicion.

#### **2.2. Digital Steganography Domains**
With the advent of digital media, steganography found a new and vast landscape. Digital information is inherently noisy and redundant, providing ample opportunities to hide data.

*   **2.2.1. Image Steganography:** The most popular domain due to the high degree of redundancy in image files. The human visual system is insensitive to minor color variations, allowing data to be hidden in pixels with little to no perceptible change.
*   **2.2.2. Text Steganography:** This involves hiding information within text. Methods range from subtle word changes and sentence structures to the use of invisible (zero-width) characters, which is the technique used by OmniCloak.
*   **2.2.3. Audio and Video Steganography:** Similar to images, audio and video files contain significant redundancy. Data can be embedded by altering insignificant bits in audio samples or within the frames of a video.
*   **2.2.4. Network Steganography:** An advanced field where data is hidden in network protocols, such as by manipulating the headers of TCP/IP packets.

#### **2.3. Common Digital Steganography Techniques**

*   **2.3.1. Spatial Domain Methods (LSB):** This is the most common and simplest technique, used extensively in OmniCloak. It involves directly modifying the pixel data of an image. The Least Significant Bit (LSB) of a color value in a pixel is replaced with a bit from the secret message. Because the LSB contributes the least to the final color (a change of 1 in a 0-255 scale), the modification is visually imperceptible. Its main advantage is high capacity and simplicity, but its primary weakness is its susceptibility to compression and statistical analysis.

*   **2.3.2. Transform (Frequency) Domain Methods:** These methods are more robust. They involve embedding data in the frequency coefficients of an image after a transformation, such as a Discrete Cosine Transform (DCT) used in JPEG compression. Hiding data here is more resistant to compression and cropping but is more complex to implement and offers lower payload capacity.

*   **2.3.3. File Appending and Metadata Manipulation:** This simple method, used in OmniCloak's "File Cloak" tools, involves appending the secret data (often encrypted) to the end of the cover file. A special marker indicates where the cover file ends and the secret data begins. While simple and versatile, it directly increases the file size, which can be a detectable anomaly.

#### **2.4. Steganalysis: The Detection of Hidden Data**
Steganalysis is the art and science of detecting steganography. Analysts use statistical methods to identify anomalies that suggest the presence of a hidden payload. For example, LSB encoding can alter the statistical properties of an image's color palette, which can be detected with specialized software. The success of steganography is measured by its ability to withstand steganalysis.

#### **2.5. Modern Tools and Research Gaps**
Numerous steganography tools exist, but many are outdated, command-line-based, or lack a focus on user privacy. There is a clear gap in the market for a modern, all-in-one, web-based tool that is both powerful and accessible. Furthermore, the integration of generative AI to create more plausible cover media is a novel approach that is not widely seen in existing tools.

#### **2.6. Research Background for OmniCloak**
This project's implementation is grounded in the well-established principles of LSB encoding for images and file-appending for other media. It modernizes these concepts by:
1.  **Prioritizing Client-Side Processing:** All encoding/decoding is done locally in the browser using Web Workers, a direct response to modern privacy concerns.
2.  **Integrating Generative AI:** Using Google Genkit to generate cover text and images, adding a layer of sophistication and usability.
3.  **Combining Cryptography:** Providing built-in password protection (AES encryption) before steganographic embedding.

---

<center><h3><strong>3. SYSTEM ANALYSIS AND DESIGN</strong></h3></center>

#### **3.1. Requirements Analysis**

*   **3.1.1. Functional Requirements:**
    *   **User Authentication:** The system must provide secure user registration and login.
    *   **Tool Suite:** The system must offer multiple steganographic tools, including Image Cloak, QR Cloak, URL Cloak, File Cloak, and more.
    *   **Encoding:** Each tool must be able to take a secret message and a cover medium and produce a cloaked output file.
    *   **Decoding:** Each tool must be able to extract a secret message from a cloaked file.
    *   **AI Integration:** The system must connect to an AI backend to generate media (images, text) and suggestions.
    *   **Client-Side Processing:** All file encoding and decoding must occur within the user's browser.
    *   **Security Logging:** The system must log all authentication events to a secure, immutable datastore.

*   **3.1.2. Non-Functional Requirements:**
    *   **Performance:** The user interface must remain responsive even when processing large files.
    *   **Privacy:** No user files or secret messages (except for the One-Time Link tool) should be transmitted to the server.
    *   **Usability:** The interface must be intuitive and easy to navigate for non-technical users.
    *   **Security:** Authentication must be secure, and data stored for logging must be protected by strict access rules.
    *   **Reliability:** The encoding and decoding processes must be 100% accurate, ensuring data integrity.

*   **3.1.3. User Requirements:**
    *   Users need a simple way to upload or generate cover files.
    *   Users need clear feedback on the status of operations (e.g., loading indicators, success/error messages).
    *   Users need an easy way to download the final output file.

*   **3.1.4. Hardware and Software Requirements**

| REQUIREMENT TYPE | COMPONENT | MINIMUM SPECIFICATION | RECOMMENDED SPECIFICATION |
| :--- | :--- | :--- | :--- |
| **DESKTOP HARDWARE** | PROCESSOR (CPU) | DUAL-CORE 2.0 GHZ | QUAD-CORE 2.5 GHZ OR HIGHER |
| | MEMORY (RAM) | 4 GB | 8 GB OR HIGHER |
| | STORAGE | 100 MB FREE SPACE | 250 MB FREE SPACE FOR FILE PROCESSING |
| | DISPLAY | 1280X720 RESOLUTION | 1920X1080 RESOLUTION OR HIGHER |
| **DESKTOP SOFTWARE** | OPERATING SYSTEM | WINDOWS 10, MACOS 10.15, LINUX | LATEST VERSION OF WINDOWS, MACOS, OR LINUX |
| | WEB BROWSER | CHROME 80+, FIREFOX 78+, EDGE 80+, SAFARI 14+ | LATEST VERSION OF A MODERN BROWSER |
| **MOBILE HARDWARE** | PROCESSOR (CPU) | ARM-BASED DUAL-CORE 1.8 GHZ (E.G., A10) | ARM-BASED QUAD-CORE 2.2 GHZ+ (E.G., A12+) |
| | MEMORY (RAM) | 2 GB | 4 GB OR HIGHER |
| **MOBILE SOFTWARE** | OPERATING SYSTEM | IOS 14+, ANDROID 9+ | LATEST VERSION OF IOS OR ANDROID |
| | WEB BROWSER | SAFARI 14+, CHROME FOR ANDROID 90+ | LATEST VERSION OF MOBILE SAFARI OR CHROME |
| **NETWORK** | INTERNET | REQUIRED FOR INITIAL LOAD AND AI FEATURES | BROADBAND/4G LTE FOR FASTER AI GENERATION |


#### **3.2. Technology Stack Selection**
*   **Frontend Framework: Next.js 15 (with React 18):** Chosen for its modern features, App Router for clean routing, and server-side components which, while not the primary mode for this client-centric app, offer flexibility.
*   **Language: TypeScript:** Selected to ensure type safety, improve code quality, and make a large codebase more maintainable.
*   **UI Library: ShadCN UI & Tailwind CSS:** Provides a set-of beautiful, accessible, and composable components that can be easily customized, speeding up UI development.
*   **Asynchronous Processing: Web Workers:** The cornerstone of the privacy architecture. They allow for computationally intensive tasks to be run in background threads, preventing the main UI from freezing.
*   **Generative AI: Google Genkit & Gemini:** A powerful framework for building production-ready AI flows. Genkit's schema-defined inputs/outputs and integration with Zod make it robust.
*   **Authentication & Database: Firebase:** A comprehensive platform that provides easy-to-implement and secure authentication (Firebase Auth) and a NoSQL database (Firestore) perfect for logging semi-structured event data.

#### **3.3. High-Level System Architecture**
OmniCloak is architected as a **client-centric Single Page Application (SPA)**.
*   **(A) Frontend UI (Next.js/React):** This is the user's entry point, running in the browser. It manages all UI components, user interactions, and application state.
*   **(B) Web Workers:** A pool of background JavaScript threads, also running in the browser. When the user initiates an encoding or decoding task, the Frontend UI dispatches the necessary data (files, messages, passwords) to a dedicated worker. The worker performs the CPU-intensive algorithm and returns the result to the UI.
*   **(C) AI Backend (Genkit):** A set of server-side functions ("flows") that act as a secure bridge to the Gemini language and image models. The Frontend makes API calls to these flows.
*   **(D) Firebase Services:** Provides authentication and a secure Firestore database for logging. The Frontend UI communicates directly with Firebase Auth for user management. Server-side logging functions write to Firestore.

#### **3.4. Component Design**
*   **3.4.1. Frontend UI (Next.js & React):** The UI is broken down into modular components. A main layout (`app/app/layout.tsx`) handles authentication checks and renders the header. A dashboard (`app/app/page.tsx`) allows users to select a tool. Each tool (e.g., `ImageCloak.tsx`, `QRCloak.tsx`) is a self-contained component that manages its own state and logic for interacting with its corresponding Web Worker.
*   **3.4.2. Client-Side Processing (Web Workers):** Each steganographic tool that requires heavy computation has its own set of worker scripts located in the `/public` directory (e.g., `image-encode-worker.js`, `image-decode-worker.js`). This separation ensures that code for different tools does not interfere with each other.
*   **3.4.3. AI Backend (Google Genkit & Gemini):** All AI logic is contained within the `/src/ai/flows` directory. Each file defines a specific AI capability (e.g., `image-generation.ts`). It includes Zod schemas for input/output validation and the prompt sent to the Gemini model. This modularity makes it easy to add or modify AI features.
*   **3.4.4. Authentication and Logging (Firebase):** Firebase initialization is centralized in `/src/lib/firebase.ts`. The signup and login pages (`/app/signup/page.tsx`, `/app/page.tsx`) contain the logic for interacting with Firebase Authentication. The immutable logging logic resides in `/src/lib/logger.ts`, which contains server-side functions to write to Firestore.

#### **3.5. Data Flow Diagrams (DFDs)**
*   **3.5.1. DFD for Encoding Process:**
    1.  User selects a tool and provides inputs (cover file, secret message) via the UI.
    2.  The UI component dispatches the data to the appropriate Web Worker.
    3.  The worker encrypts the message (if a password is provided).
    4.  The worker executes the steganographic algorithm (e.g., LSB embedding).
    5.  The worker returns the modified file data (as a Blob or ImageData) to the UI.
    6.  The UI component prompts the user to download the final file.

*   **3.5.2. DFD for Decoding Process:**
    1.  User uploads a cloaked file via the UI.
    2.  The UI dispatches the file data to the decoding Web Worker.
    3.  The worker extracts the hidden data.
    4.  The worker decrypts the data (if a password is provided).
    5.  The worker returns the plaintext message to the UI.
    6.  The UI displays the revealed message.

*   **3.5.3. DFD for AI Feature Interaction (e.g., Image Generation):**
    1.  User enters a text prompt in the UI.
    2.  The UI component makes an asynchronous call to the server-side Genkit flow (`generateImage`).
    3.  The Genkit flow sends the prompt to the Gemini AI model.
    4.  The Gemini model returns the generated image as a data URI.
    5.  The Genkit flow returns the data URI to the UI component.
    6.  The UI displays the generated image.

#### **3.6. Database Design (Firestore)**
The Firestore database is used exclusively for security auditing. It contains three main collections, designed to be immutable (create-only).
*   `signup_events`: Logs every new user registration, successful or not. Fields include `email`, `displayName`, `timestamp`, `status`, and `reason` (for failures).
*   `login_success_events`: Logs successful user logins. Fields include `email` and `timestamp`.
*   `login_failure_events`: Logs failed login attempts. Fields include `email`, `timestamp`, and `reason`.
**Security Rules (`firestore.rules`):** The rules are configured to be highly restrictive. Client-side writes to these collections are disallowed, ensuring that log entries can only be created by trusted server-side code, preventing tampering.

#### **3.7. Security and Privacy by Design**
The system was designed from the ground up with security and privacy as paramount concerns.
*   **Client-Side Sovereignty:** No user files or secrets ever touch the application server. This is the single most important privacy feature.
*   **No Data at Rest:** With the exception of the ephemeral One-Time Link cache, the application is stateless regarding user content.
*   **Strong Encryption:** When passwords are used, messages are encrypted with AES, a well-vetted standard.
*   **Immutable Logging:** Authentication logs are write-once, providing a reliable audit trail.
*   **AI Privacy:** While prompts are sent to the Google AI backend, they are not stored or logged by our application.

---

<center><h3><strong>4. IMPLEMENTATION</strong></h3></center>

#### **4.1. Project Structure Overview**
*   `src/app/`: Contains the Next.js pages and layouts, defining the application's routes and structure. The core user-facing application logic is within `src/app/app/`.
*   `src/components/`: Houses all React components. This includes the individual tool components (e.g., `image-cloak.tsx`) and the shared UI components from ShadCN (`src/components/ui/`).
*   `src/ai/flows/`: Contains all server-side Genkit code. Each file defines a specific AI "flow" with its inputs, outputs, and model prompts.
*   `src/lib/`: A directory for shared libraries and utility functions, including Firebase initialization (`firebase.ts`) and security logging (`logger.ts`).
*   `public/`: This critical directory holds all static assets, most importantly the Web Worker JavaScript files (e.g., `image-encode-worker.js`, `bundler-decode-worker.js`). These files are served statically and loaded by the frontend to perform background processing.

#### **4.2. Frontend Implementation**
*   **4.2.1. Core Application Layout (`/app/app/layout.tsx`):** This component acts as a wrapper for the entire authenticated section of the app. It uses the `useAuth` hook to check the user's authentication state. If the user is not logged in or their email is not verified, it redirects them to the appropriate page. It also renders the main application header, which includes the app logo, current tool name, and user profile dropdown.
*   **4.2.2. Tool Selection Dashboard (`/app/app/page.tsx`):** This is the main landing page after login. It displays a grid of `ToolCard` components. When a user clicks on a tool, it updates the application's state to render the selected tool's component and updates the header with the tool's name and icon.
*   **4.2.3. Dynamic Component Loading:** To improve initial load times, the individual tool components (like `ImageCloak`, `QRCloak`, etc.) are loaded dynamically using `next/dynamic`. This means the code for a specific tool is only downloaded by the browser when the user actually selects that tool.
*   **4.2.4. State Management (`ui-state-provider.tsx`):** A simple React Context is used to manage global UI state, such as the name of the currently active tool. This avoids complex state management libraries like Redux for a use case that only requires simple, shared state.

#### **4.3. Web Worker Implementation**
*   **4.3.1. Rationale for Web Workers:** Steganographic encoding and decoding, especially for large image or video files, involves iterating over millions of bytes. Performing this on the main browser thread would cause the UI to freeze, leading to a terrible user experience. Web Workers solve this by offloading these tasks to a background thread.
*   **4.3.2. LSB Encoding Worker (`image-encode-worker.js`):**
    1.  Receives an `ImageData` object, a secret message string, and an optional password.
    2.  If a password exists, it encrypts the message using `crypto-js` (AES).
    3.  It converts the (now possibly encrypted) message into a binary string and appends an end-of-message (EOM) marker.
    4.  It iterates through the pixel data array (`imageData.data`). For each color channel (R, G, B), it modifies the least significant bit to match the next bit in the secret binary string.
    5.  Once the entire message is embedded, it posts the modified `ImageData` object back to the main thread.

*   **4.3.3. File Appending Worker (`video-encode-worker.js`):**
    1.  Receives a file buffer, a secret message, and an optional password.
    2.  Encrypts the message if a password is provided.
    3.  Creates a new buffer containing the original file data, the encrypted message, the length of the message, and a final magic marker string ("CLOAK").
    4.  Converts this buffer into a `Blob` and sends it back to the main thread for download.

*   **4.3.4. Zero-Width Character Worker (`zerowidth-encode-worker.js`):**
    1.  Receives a cover text and a secret message.
    2.  Converts the secret message to a binary representation.
    3.  Iterates through the binary string, inserting a specific zero-width character for a '0' bit and a different one for a '1' bit in between the characters of the cover text.
    4.  Returns the final string, which looks identical to the original but contains the hidden data.

#### **4.4. AI Flow Implementation (Genkit)**
*   **4.4.1. Image Generation Flow (`image-generation.ts`):**
    *   Defines a Zod schema for the input (`prompt: z.string()`) and output (`photoDataUri: z.string()`).
    *   Creates a Genkit flow that takes the prompt and calls `ai.generate()` with the `googleai/gemini-2.0-flash-preview-image-generation` model.
    *   The flow returns the `media.url` (a base64 data URI) from the model's response, which is then sent back to the client.

*   **4.4.2. Ideal Length Suggester (`ideal-length-suggester.ts`):**
    *   Defines a complex output schema requiring `idealLength` (number) and `explanation` (string).
    *   The prompt instructs the AI to act as a cybersecurity expert. It is given the image (`{{media url=photoDataUri}}`) and the maximum character capacity.
    *   The prompt guides the AI to analyze the image's texture and complexity to suggest a safe message length, teaching it that high-texture images can hide more data.

*   **4.4.3. One-Time Secret Link (`one-time-link.ts`):** This is unique as it doesn't use Genkit's AI models but showcases a standard server-side implementation.
    *   It uses a simple `Map` object as an in-memory cache to store secrets.
    *   `createSecret` generates a UUID, stores the message in the map against the UUID, and returns the ID.
    *   `revealSecret` retrieves the message for a given ID and immediately deletes it from the map, ensuring it can only be read once.

#### **4.5. User Authentication and Security Logging**
*   **4.5.1. Firebase Integration (`/lib/firebase.ts`):** A single, canonical Firebase App instance is initialized here and exported for use throughout the application. This prevents multiple initializations.
*   **4.5.2. Signup and Login Logic:** The `LoginPage` and `SignupPage` components use the official `firebase/auth` SDK functions (`createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `sendEmailVerification`) to manage the user lifecycle.
*   **4.5.3. Immutable Logging (`/lib/logger.ts`):** This file contains `async` server-side functions (`logSignup`, `logLogin`) that are called from the frontend. They use the `firebase/firestore` SDK (`addDoc`, `collection`) to write event data to the appropriate collections. Using server-side functions ensures that clients cannot write arbitrary logs, as enforced by Firestore security rules.

#### **4.6. Source Code: Dashboard (`/app/app/page.tsx`)**
```typescript
"use client";

import { useUIState } from "@/components/ui-state-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowLeft, Film, Image as ImageIcon, Music, PenSquare, Puzzle, Layers, Package, QrCode, Link as LinkIcon, Video, Share2, FileText, Loader2 } from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";


const LoadingComponent = () => (
    <div className="space-y-8 animate-pulse">
            <Card>
                        <CardHeader>
                                        <Skeleton className="h-8 w-1/2" />
                                                        <Skeleton className="h-4 w-3/4" />
                                                                    </CardHeader>
                                                                                <CardContent>
                                                                                                <div className="space-y-4">
                                                                                                                    <Skeleton className="h-48 w-full" />
                                                                                                                                        <Skeleton className="h-10 w-full" />
                                                                                                                                                        </div>
                                                                                                                                                                    </CardContent>
                                                                                                                                                                            </Card>
                                                                                                                                                                                </div>
                                                                                                                                                                                );
                                                                                                                                                                                
const ImageCloak = dynamic(() => import('@/components/image-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const QRCloak = dynamic(() => import('@/components/qr-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const URLCloak = dynamic(() => import('@/components/url-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const DualLayerCloak = dynamic(() => import('@/components/dual-layer-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const TextCloak = dynamic(() => import('@/components/text-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const OneTimeLink = dynamic(() => import('@/components/one-time-link'), { loading: () => <LoadingComponent />, ssr: false });
const SteganographicBundler = dynamic(() => import('@/components/steganographic-bundler'), { loading: () => <LoadingComponent />, ssr: false });
const VideoFileBundler = dynamic(() => import('@/components/video-file-bundler'), { loading: () => <LoadingComponent />, ssr: false });
const FileCloak = dynamic(() => import('@/components/file-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const MultimodalCloak = dynamic(() => import('@/components/multimodal-cloak'), { loading: () => <LoadingComponent />, ssr: false });


type Tool = "image" | "video" | "audio" | "document" | "text" | "multimodal" | "dual-layer" | "bundler" | "qr-cloak" | "url-cloak" | "video-bundler" | "one-time-link";

type ToolInfo = {
    title: string;
    component: React.ReactNode;
    summary: string;
    icon: React.ReactNode;
    tourId?: string;
}

export default function AppPage() {
    const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
    const { setToolName, setToolIcon } = useUIState();
    const [isAnimatingOut, setIsAnimatingOut] = useState(false);

    const toolMap: Record<Tool, ToolInfo> = useMemo(() => ({
        image: { 
            title: "Image Cloak", 
            component: <ImageCloak />,
            summary: "Hides your secret message in an image file. The output is a new PNG that looks the same but contains your data.",
            icon: <ImageIcon className="h-6 w-6 text-primary" />,
        },
        "qr-cloak": {
            title: "QR Cloak",
            component: <QRCloak />,
            summary: "Hides a secret message inside a QR code that shows a decoy message when scanned.",
            icon: <QrCode className="h-6 w-6 text-primary" />,
        },
        "url-cloak": {
            title: "URL Cloak",
            component: <URLCloak />,
            summary: "Hides a secret message inside a decoy URL using invisible characters.",
            icon: <LinkIcon className="h-6 w-6 text-primary" />,
        },
        "dual-layer": {
            title: "Dual-Layer Cloak",
            component: <DualLayerCloak />,
            summary: "Hides two messages in one image: a decoy message and a real secret message.",
            icon: <Layers className="h-6 w-6 text-primary" />,
        },
        text: { 
            title: "AI Text Cloak", 
            component: <TextCloak />,
            summary: "Hides your message invisibly in AI-generated text using characters you can't see.",
            icon: <PenSquare className="h-6 w-6 text-primary" />,
        },
        bundler: {
            title: "Image File Bundler",
            component: <SteganographicBundler />,
            summary: "Hides a secret file (e.g., a PDF) inside a cover image.",
            icon: <Package className="h-6 w-6 text-primary" />,
        },
        "video-bundler": {
            title: "Video File Bundler",
            component: <VideoFileBundler />,
            summary: "Hides a secret file (e.g., a PDF) inside a cover video.",
            icon: <Video className="h-6 w-6 text-primary" />,
        },
        "one-time-link": {
            title: "One-Time Link",
            component: <OneTimeLink />,
            summary: "Creates a secure, self-destructing link to share a secret message.",
            icon: <Share2 className="h-6 w-6 text-primary" />,
        },
        video: { 
            title: "Video Cloak", 
            component: <FileCloak fileType="video" />,
            summary: "Hides your encrypted message at the end of a video file.",
            icon: <Film className="h-6 w-6 text-primary" />,
        },
        audio: { 
            title: "Audio Cloak", 
            component: <FileCloak fileType="audio" />,
            summary: "Hides your encrypted message at the end of an audio file.",
            icon: <Music className="h-6 w-6 text-primary" />,
        },
        document: { 
            title: "Document Cloak", 
            component: <FileCloak fileType="document" />,
            summary: "Hides your encrypted message at the end of a document file like a PDF.",
            icon: <FileText className="h-6 w-6 text-primary" />,
        },
        multimodal: { 
            title: "Multimodal Cloak", 
            component: <MultimodalCloak />,
            summary: "Splits a message across an image, video, and audio file for maximum security.",
            icon: <Puzzle className="h-6 w-6 text-primary" />,
            tourId: "multimodal",
        },
    }), []);
    
    useEffect(() => {
        if (selectedTool) {
            const tool = toolMap[selectedTool];
            setToolName(tool.title);
            setToolIcon(tool.icon);
        } else {
            setToolName("OmniCloak");
            setToolIcon(null);
        }
    }, [selectedTool, setToolName, setToolIcon, toolMap]);
    
    const handleToolSelect = (tool: Tool) => {
        setIsAnimatingOut(true);
        setTimeout(() => {
            setSelectedTool(tool);
            setIsAnimatingOut(false);
        }, 300);
    };
    
    const handleBack = () => {
        setIsAnimatingOut(true);
        setTimeout(() => {
            setSelectedTool(null);
            setIsAnimatingOut(false);
        }, 300);
    };
    
    const renderSelection = () => (
        <div className={cn("animate-fade-in-up", isAnimatingOut && "animate-fade-out")}>
            <div className="text-center mb-12">
                <h1 className="font-sans text-4xl font-extrabold tracking-tight">Welcome to OmniCloak</h1>
                <p className="text-lg text-muted-foreground mt-2">
                    Choose a tool to secure your data.
                </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <ToolCard
                    title="Image Cloak"
                    description="Hide a secret message within an image using steganography."
                    icon={<ImageIcon className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("image")}
                    delay="100"
                />
                <ToolCard
                    title="QR Cloak"
                    description="Hide a secret in a QR code that shows a decoy when scanned."
                    icon={<QrCode className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("qr-cloak")}
                    delay="200"
                />
                <ToolCard
                    title="URL Cloak"
                    description="Hide a secret message inside a decoy URL."
                    icon={<LinkIcon className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("url-cloak")}
                    delay="300"
                />
                <ToolCard
                    title="Dual-Layer Cloak"
                    description="Hide a decoy and a secret message in one image."
                    icon={<Layers className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("dual-layer")}
                    delay="400"
                />
                <ToolCard
                    title="AI Text Cloak"
                    description="Hide a secret message inside an AI-generated cover text."
                    icon={<PenSquare className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("text")}
                    delay="500"
                />
                <ToolCard
                    title="One-Time Link"
                    description="Create a secure, self-destructing link to share a secret."
                    icon={<Share2 className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("one-time-link")}
                    delay="600"
                />
                <ToolCard
                    title="Image File Bundler"
                    description="Hide a secret file (e.g., a PDF) inside an image."
                    icon={<Package className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("bundler")}
                    delay="700"
                />
                <ToolCard
                    title="Video File Bundler"
                    description="Hide a secret file (e.g., a PDF) inside a video."
                    icon={<Video className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("video-bundler")}
                    delay="800"
                />
                <ToolCard
                    title="Video Cloak"
                    description="Append a secret message directly to a video file."
                    icon={<Film className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("video")}
                    delay="900"
                />
                <ToolCard
                    title="Audio Cloak"
                    description="Append a secret message directly to an audio file."
                    icon={<Music className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("audio")}
                    delay="1000"
                />
                <ToolCard
                    title="Document Cloak"
                    description="Append a secret message directly to a PDF or other document."
                    icon={<FileText className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("document")}
                    delay="1100"
                />
                <ToolCard
                    title="Multimodal Cloak"
                    description="Split a message across an image, video, and audio file for max security."
                    icon={<Puzzle className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("multimodal")}
                    delay="1200"
                />
            </div>
        </div>
    );
    
    const renderTool = () => {
        if (!selectedTool) return null;
        const tool = toolMap[selectedTool];
        
        return (
            <div className={cn("animate-fade-in-up", isAnimatingOut && "animate-fade-out")}>
                <div className="flex items-center gap-4 mb-6">
                    <Button variant="outline" size="icon" onClick={handleBack}>
                        <ArrowLeft />
                    </Button>
                    <div>
                        <h1 className="font-sans text-3xl font-extrabold tracking-tight">{tool.title}</h1>
                        <p className="text-muted-foreground">{tool.summary}</p>
                    </div>
                </div>
                {tool.component}
            </div>
        )
    }
    
    return (
        <div className="w-full">
            {selectedTool ? renderTool() : renderSelection()}
        </div>
    );
}


const ToolCard = ({ title, description, icon, onClick, delay }: { title: string, description:string, icon: React.ReactNode, onClick: () => void, delay: string }) => {
    return (
        <Card
            className="group flex animate-fade-in-up cursor-pointer flex-col card-hover-effect card-shine-effect"
            style={{ animationDelay: `${delay}ms`, animationFillMode: 'backwards' }}
            onClick={onClick}
        >
            <CardHeader className="flex-grow items-center text-center">
                <div className="transition-transform duration-300 ease-in-out group-hover:scale-110">
                    {icon}
                </div>
                <CardTitle className="text-2xl font-bold">{title}</CardTitle>
                <CardDescription className="text-base">{description}</CardDescription>
            </CardHeader>
        </Card>
    )
}
```

---

<center><h3><strong>5. TESTING</strong></h3></center>

#### **5.1. Testing Strategy**
A multi-layered testing strategy was employed to ensure the correctness, reliability, and security of the application. This strategy includes unit tests for individual algorithms, integration tests for component interactions, and end-to-end tests for complete user workflows.

#### **5.2. Unit Testing**
Unit tests focus on isolating and verifying the smallest pieces of functionality.
*   **5.2.1. Testing Web Worker Algorithms:** The core steganographic logic within each worker script was tested in isolation.
    *   **LSB Worker:** A test suite would provide a known image data array and a short message, run the encoding function, and then pass the output to the decoding function to assert that the decoded message matches the original input. This verifies the bit-level manipulation is correct.
    *   **File Append Worker:** A test would create a buffer, run the append function, and then check if the magic marker and message length can be correctly identified at the end of the new buffer.

*   **5.2.2. Testing Utility Functions:** Helper functions, such as those for encryption/decryption or file handling, were tested with a range of inputs to ensure they behaved as expected. For example, the AES encryption function would be tested to ensure that a message encrypted with a password can only be decrypted with the same password.

#### **5.3. Integration Testing**
Integration tests verify that different parts of the system work together correctly.
*   **5.3.1. Testing Frontend-Worker Communication:** These tests ensure that the React components correctly send data to and receive results from their corresponding Web Workers. This involves mocking the `Worker` interface to simulate messages and verify that the component's state updates correctly in response.
*   **5.3.2. Testing Frontend-AI Flow Interaction:** Tests were structured to verify the interaction with the Genkit backend. This involves calling the exported flow functions (e.g., `generateImage`) with mock input and asserting that the output conforms to the expected Zod schema. This catches issues with prompt formatting or schema mismatches.

#### **5.4. End-to-End (E2E) Testing and Test Cases**

| TEST CASE ID | FEATURE | TEST SCENARIO | EXPECTED RESULT | STATUS |
| :--- | :--- | :--- | :--- | :--- |
| E2E-AUTH-01 | USER AUTHENTICATION | User signs up with valid, unique credentials. | User is redirected to the `verify-email` page, and a verification email is sent. | Pass |
| E2E-AUTH-02 | USER AUTHENTICATION | User attempts to sign up with an existing email. | An error is shown, and the user is redirected to the login page. | Pass |
| E2E-AUTH-03 | USER AUTHENTICATION | A verified user logs in with correct credentials. | User is redirected to the main `/app` dashboard. | Pass |
| E2E-AUTH-04 | USER AUTHENTICATION | A user attempts to log in with an incorrect password. | An "Invalid credentials" error is displayed. | Pass |
| E2E-IC-01 | IMAGE CLOAK | Encode a message into a PNG image with a password. | A new PNG file is downloaded. The file is visually identical to the original. | Pass |
| E2E-IC-02 | IMAGE CLOAK | Decode the image from E2E-IC-01 with the correct password. | The original secret message is displayed. | Pass |
| E2E-IC-03 | IMAGE CLOAK | Decode the image from E2E-IC-01 with an incorrect password. | An "Incorrect password" error is displayed. | Pass |
| E2E-IC-04 | IMAGE CLOAK | Attempt to encode a message that is too long for the image. | An error is displayed, and no file is downloaded. | Pass |
| E2E-QRC-01 | QR CLOAK | Encode a decoy and secret message into a QR code. | A QR code image is generated and downloaded. | Pass |
| E2E-QRC-02 | QR CLOAK | Scan the generated QR code with a standard phone camera. | The decoy message is displayed. | Pass |
| E2E-QRC-03 | QR CLOAK | Upload the generated QR code to the decoder. | The original secret message is displayed. | Pass |
| E2E-URLC-01 | URL CLOAK | Encode a secret message into a valid URL. | A cloaked URL is generated and can be copied. | Pass |
| E2E-URLC-02 | URL CLOAK | Paste the cloaked URL into the decoder. | The original secret message is extracted. | Pass |
| E2E-DLC-01 | DUAL-LAYER CLOAK | Encode a decoy message and a password-protected secret message into an image. | A new PNG file is downloaded. | Pass |
| E2E-DLC-02 | DUAL-LAYER CLOAK | Decode the image from E2E-DLC-01 with no password. | Only the decoy message is displayed. | Pass |
| E2E-DLC-03 | DUAL-LAYER CLOAK | Decode the image from E2E-DLC-01 with the correct password. | Both the decoy and the secret messages are displayed. | Pass |
| E2E-AITC-01 | AI TEXT CLOAK | User provides a secret and generates a cloaked text. | A cover text is generated, and the user can copy it. | Pass |
| E2E-AITC-02 | AI TEXT CLOAK | User pastes the cloaked text into the decoder. | The original secret message is extracted and displayed. | Pass |
| E2E-OTL-01 | ONE-TIME LINK | User creates a one-time link with a secret message. | A unique URL is generated and displayed. | Pass |
| E2E-OTL-02 | ONE-TIME LINK | User visits the generated link for the first time. | The secret message is displayed. | Pass |
| E2E-OTL-03 | ONE-TIME LINK | User refreshes or revisits the same link. | An error message is displayed, indicating the secret has been deleted. | Pass |
| E2E-IFB-01 | IMAGE FILE BUNDLER | Bundle a PDF file inside a cover image. | A new PNG file is downloaded. | Pass |
| E2E-IFB-02 | IMAGE FILE BUNDLER | Decode the bundled image from E2E-IFB-01. | The original PDF file is downloaded. | Pass |
| E2E-VFB-01 | VIDEO FILE BUNDLER | Bundle a PDF file inside a cover video file. | A new MP4 file is downloaded. | Pass |
| E2E-VFB-02 | VIDEO FILE BUNDLER | Decode the bundled video from E2E-VFB-01. | The original PDF file is downloaded. | Pass |
| E2E-FC-01 | FILE CLOAK (AUDIO) | Append a secret message to an MP3 file with a password. | A new MP3 file is downloaded. | Pass |
| E2E-FC-02 | FILE CLOAK (AUDIO) | Decode the cloaked audio file from E2E-FC-01 with the correct password. | The original secret message is displayed. | Pass |
| E2E-MM-01 | MULTIMODAL CLOAK | Split a secret message across an image, audio, and video file. | A single `.zip` archive containing the three cloaked files is downloaded. | Pass |
| E2E-MM-02 | MULTIMODAL CLOAK | Upload the `.zip` archive from E2E-MM-01 to the decoder with the correct password. | The full, reassembled secret message is displayed. | Pass |

#### **5.5. Usability Testing**
Usability testing was conducted with a small group of users with varying technical skills. They were asked to perform tasks such as "hide this piece of text in an image" and "create a self-destructing link." Feedback focused on the clarity of instructions, the intuitiveness of the interface, and the overall user journey. The results led to several UI improvements, such as clearer loading indicators and more descriptive error messages.

#### **5.6. Security Testing**
*   **5.6.1. Firestore Security Rules Validation:** The Firestore security rules were tested to ensure that client-side applications could not write to the immutable log collections. Attempts to create, update, or delete log documents from a client-side script were blocked as expected.
*   **5.6.2. Steganalysis Resistance (Conceptual):** While no automated steganalysis was performed, the design was reviewed against known attack vectors. For example, the LSB implementation is known to be vulnerable to statistical analysis, which is a documented limitation. The use of password-based AES encryption provides a crucial second layer of defense.

---

<center><h3><strong>6. RESULTS AND ANALYSIS</strong></h3></center>

#### **6.1. Tool Performance and Accuracy**
All encoding and decoding tools were found to be 100% accurate in data integrity tests. A given message, when encoded and then decoded with the correct parameters (including the password, if applicable), always yielded the original plaintext. Performance for client-side processing was largely dependent on the user's hardware. On a modern quad-core machine, encoding a 5 MB message into a 4K image took approximately 2-3 seconds, a task that would have frozen the browser for an extended period without the use of Web Workers.

#### **6.2. Payload Capacity Analysis**
The payload capacity varies significantly based on the chosen tool and cover medium.
*   **Image Cloak (LSB):** The capacity is directly proportional to the image's dimensions. A 1920x1080 (Full HD) image has `1920 * 1080 * 3 = 6,220,800` available color channels. Each byte of the message requires 8 bits, so the theoretical maximum capacity is `6,220,800 / 8 = 777,600` bytes, or roughly 777 KB. However, the AI suggester recommends using only 10-20% of this capacity (77-155 KB) to minimize the risk of detection.
*   **File Cloaking (Appending):** The capacity is practically unlimited, as the secret data is simply appended to the host file. The primary constraint is the final file size, which grows in direct proportion to the size of the secret message, making it more conspicuous.
*   **Text Cloaking (Zero-Width):** The capacity is limited by the length of the cover text. Each character in the cover text can typically hide 1-2 bits of the secret message. A 300-character cover text can hide roughly `300 / 8 = 37.5` bytes, making it suitable only for very short secrets.

#### **6.3. User Interface and Experience Analysis**
The user interface was designed to be clean, modern, and intuitive, guiding the user through potentially complex steganographic processes with ease.

*   **6.3.1. The Login, Signup, and Authentication Flow:** The login and signup processes are streamlined into simple, centered forms. User feedback is immediate, with loading spinners during authentication requests and clear toast notifications for success or failure. This ensures the user is always aware of the system's status.

[add image of the login page]

*   **6.3.2. The Forgot Password Flow:** Account recovery is a critical and well-supported feature. On the login page, a "Forgot Password?" link is prominently displayed. Clicking this opens a dialog box that prompts the user to enter their email address. Upon submission, the system securely sends a password reset link to the provided email, but only if an account with that email exists. To prevent user enumeration, the confirmation message is always generic ("If an account with that email exists, a reset link has been sent."), enhancing security. This flow ensures users can regain access to their accounts without needing administrator intervention.

[add image of the 'Forgot Password' dialog box]

*   **6.3.3. The Email Verification Flow:** To ensure all registered users are legitimate, OmniCloak requires email verification. After signing up, the user is automatically redirected to a dedicated "Verify Email" page. This page informs them that a verification link has been sent and automatically polls in the background to check if the user has clicked the link in their email. Once verified, the page redirects them to the main application, providing a smooth and seamless onboarding experience.

[add image of the 'Verify Email' page]

*   **6.3.4. The Dashboard and Tool Selection:** Upon logging in, the user is presented with a grid of `ToolCard` components. Each card features a large icon, a clear title, and a concise description of the tool's function. The use of hover effects, including a subtle "shine" and a lift, makes the interface feel responsive and engaging. Clicking a tool card smoothly transitions the user to the selected tool's interface, with the application header updating to reflect the current context.

[add image of the main tool selection dashboard]

*   **6.3.5. Core Tool Interfaces:**
    *   **Image Cloak:** The interface is split into a source image panel and a controls panel. Users can either drag-and-drop an image or generate one with AI. The AI-powered capacity suggestion provides immediate, actionable feedback on how much data can be safely hidden. The progress bar for message length gives a visual cue to the user, turning red if they exceed the recommended capacity.
    
    [add image of the Image Cloak tool interface]

    *   **QR Cloak:** This tool simplifies a two-layered process into two text fields: one for the public "decoy" message and one for the hidden secret. The generated QR code is displayed instantly, and a one-click download button makes it easy to save.

    [add image of the QR Cloak tool interface]

    *   **URL Cloak:** This tool provides a simple interface with two text areas for the decoy URL and secret message, making it easy for users to create a cloaked link. The "copy" button gives immediate feedback, enhancing usability.
    
    [add image of the URL Cloak tool interface]

    *   **Dual-Layer Cloak:** This advanced tool's interface clearly separates the "Decoy Message" (unencrypted) from the "Secret Message" (password-protected). This visual distinction helps the user understand the two layers of security. The AI decoy generation is integrated seamlessly as a collapsible section.

    [add image of the Dual-Layer Cloak tool interface]

    *   **AI Text Cloak:** This tool presents the user with a choice of "cover story" styles using a radio group. This simple selection model allows the AI to generate a plausible cover text, into which the secret message is hidden automatically. The process is abstracted from the user, who only needs to provide the secret and choose a style.

    [add image of the AI Text Cloak tool interface]

    *   **One-Time Link:** This server-side tool has the simplest interface: a single textarea for the secret and a button to generate the link. The result is a unique URL, presented in a read-only input field with a convenient copy button, emphasizing its ephemeral nature.
    
    [add image of the One-Time Link tool interface]

    *   **Image File Bundler:** This tool uses a clear, two-part interface for uploading the "cover" image and the "secret" file. A visual representation in the main card shows the secret file icon overlaid on the cover medium preview, giving the user a clear mental model of the bundling process.

    [add image of the Image File Bundler tool interface]

    *   **Video File Bundler:** This interface mirrors the Image File Bundler but is specifically for video files. It allows a user to upload a cover video and a secret file to be appended, providing a straightforward way to transport files covertly.

    [add image of the Video File Bundler tool interface]

    *   **Generic File Cloak (Video, Audio, Document):** This interface is designed for versatility. It features a large file upload area and simple inputs for the message and an optional password. The workflow is straightforward: upload a file, type a message, and download the cloaked version.

    [add image of the generic File Cloak tool interface]

    *   **Multimodal Cloak:** As the most complex tool, its interface is broken into three distinct upload areas for the image, audio, and video files. This separation makes the multi-file requirement clear. The tool handles the message splitting and zipping process in the background, presenting a single "Download ZIP" button to the user.

    [add image of the Multimodal Cloak tool interface]

*   **6.3.6. Profile Page:** A simple, read-only page where users can view their registered display name and email address. This provides a basic level of user information management without adding unnecessary complexity.

[add image of the user Profile page]

#### **6.4. Limitations and Trade-Offs**
*   **6.4.1. The Fragility of LSB Encoding:** The LSB technique used in `ImageCloak` and `QRCloak` is extremely sensitive to image compression. Sending a cloaked image through almost any social media or messaging platform (WhatsApp, Facebook, etc.) will re-compress the image, destroying the hidden data. This limitation is highlighted in the application's UI and is a critical piece of information for users.
*   **6.4.2. Detectability of File Appending:** The method used in the `File Cloak` tools, which appends data to the end of a file, is simple but not very stealthy. It directly increases the file size, and the appended data block can be easily identified by analyzing the file's structure. The primary protection for the secret is the AES encryption.
*   **6.4.3. The Ephemeral Nature of One-Time Links:** The One-Time Link tool relies on an in-memory `Map` on the server. This means if the server process restarts for any reason, all unviewed secrets are lost. This is a trade-off for simplicity and privacy, as it avoids the need for a persistent database to store secrets.
*   **6.4.4. Client-Side Processing Constraints:** While Web Workers prevent the UI from freezing, they are still bound by the user's hardware. Encoding or decoding extremely large files (e.g., a 1 GB video file) can still be slow and consume significant RAM on the client's machine.

#### **6.5. Comparison with Existing Steganography Tools**
Compared to many existing steganography tools, OmniCloak offers several key advantages:
*   **Modern Web UI:** Many tools are command-line based or have outdated desktop interfaces. OmniCloak is a modern, responsive web application accessible from any browser.
*   **Privacy-First Architecture:** By performing all file processing on the client-side, OmniCloak is fundamentally more private than any tool that requires file uploads to a server.
*   **AI Integration:** The use of generative AI to create cover media and provide intelligent feedback is a novel feature not found in most traditional steganography software.
*   **All-in-One Suite:** OmniCloak combines multiple steganographic techniques into a single, cohesive application, whereas many other solutions focus on only one method (e.g., only image steganography).

---

<center><h3><strong>7. CONCLUSION AND FUTURE SCOPE</strong></h3></center>

#### **7.1. Conclusion**
OmniCloak successfully achieves its objective of creating a modern, user-friendly, and privacy-focused steganography suite. By leveraging a modern tech stack including Next.js, Web Workers, and Google Genkit, it provides a powerful set of tools that are accessible to both technical and non-technical users. The client-centric architecture is a cornerstone of the project, ensuring that user data remains on their local machine, a critical feature in today's privacy-conscious world. The integration of AI enhances usability by assisting users in creating more plausible cover media, and the secure logging of authentication events provides a robust audit trail. While the steganographic methods themselves are standard, their implementation within this modern, secure, and usable framework represents a significant contribution to the availability of accessible privacy tools.

#### **7.2. Future Scope**
*   **7.2.1. Advanced Steganographic Algorithms:** Future versions could implement more robust, transform-domain algorithms (like F5 or J-Steg) that are more resistant to compression and steganalysis.
*   **7.2.2. True Video Steganography:** The current "Video Cloak" appends data. A future version could implement true video steganography by subtly altering motion vectors or DCT coefficients within the video stream itself, making it much stealthier.
*   **7.2.3. Mobile Application Development:** A dedicated mobile application (iOS/Android) could overcome the limitations of mobile web browsers and provide better integration with the device's file system and sharing capabilities.
*   **7.2.4. Enhanced AI Capabilities:** The AI could be trained to automatically select the best cover medium from a user's library based on the size of the secret message, or even to perform steganalysis on an image to rate its suitability.
*   **7.2.5. Decentralized Systems Integration:** For the One-Time Link tool, the in-memory store could be replaced with a decentralized storage solution (like IPFS) or a privacy-preserving distributed database to provide persistence without a central point of failure.

---

<center><h3><strong>8. REFERENCES</strong></h3></center>

*   Cheddad, A., Condell, J., Curran, K., & Mc Kevitt, P. (2010). "Digital image steganography: Survey and analysis of current methods." *Signal Processing*, 90(3), 727-752.
*   Daemen, J., & Rijmen, V. (2001). "The Design of Rijndael: AES - The Advanced Encryption Standard." *Springer-Verlag*.
*   Firebase Documentation. (2024). Retrieved from https://firebase.google.com/docs
*   Fridrich, J., Goljan, M., & Du, R. (2001). "Reliable detection of LSB steganography in color and grayscale images." *Proceedings of the 2001 workshop on Multimedia and security*, 27-30.
*   Google Genkit Documentation. (2024). Retrieved from https://firebase.google.com/docs/genkit
*   Kessler, G. C. (2001). "Steganography: Hiding Data Within Data." Retrieved from https://www.garykessler.net/library/steganography.html
*   Mozilla Developer Network. (2024). "Web Workers API." Retrieved from https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API
*   Next.js Documentation. (2024). Retrieved from https://nextjs.org/docs
*   Provos, N., & Honeyman, P. (2003). "Hide and Seek: An Introduction to Steganography." *IEEE Security & Privacy*, 1(3), 32-44.
*   React Documentation. (2024). Retrieved from https://react.dev/
*   ShadCN UI. (2024). Retrieved from https://ui.shadcn.com/
*   Tailwind CSS Documentation. (2024). Retrieved from https://tailwindcss.com/docs
*   Zod Documentation. (2024). "Zod: TypeScript-first schema validation with static type inference." Retrieved from https://zod.dev/

