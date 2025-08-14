// public/decode-worker.js

// IMPORTANT: This worker is NOT processed by Webpack or any bundler.
// It runs directly in the browser and has no access to `import` or `require`.
// All dependencies must be loaded using `importScripts`.

importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";
const AES_KEY_SIZE = 256 / 32; // 256-bit key
const PBKDF2_ITERATIONS = 10000;


// --- Helper Functions ---

function getEncryptionKey(password, salt) {
    return CryptoJS.PBKDF2(password, salt, {
        keySize: AES_KEY_SIZE,
        iterations: PBKDF2_ITERATIONS,
    });
}

function textToArrayBuffer(str) {
    const buf = new ArrayBuffer(str.length * 2); // 2 bytes for each char
    const bufView = new Uint16Array(buf);
    for (let i = 0, strLen = str.length; i < strLen; i++) {
        bufView[i] = str.charCodeAt(i);
    }
    return buf;
}

function arrayBufferToText(buffer) {
    return String.fromCharCode.apply(null, new Uint16Array(buffer));
}


// --- Main Logic ---

self.onmessage = async (event) => {
    try {
        const {
            imageDataUrl,
            password,
            fileBuffer
        } = event.data;

        if (imageDataUrl) {
            // SCENARIO 1: Image Steganography (for Image Cloak)
            handleImageSteganography(imageDataUrl, password);
        } else if (fileBuffer) {
            // SCENARIO 2 & 3: Full File Decryption OR File Cloaking
            await handleFileProcessing(fileBuffer, password);
        } else {
            throw new Error("Invalid worker payload. Must provide imageDataUrl or fileBuffer.");
        }
    } catch (e) {
        self.postMessage({
            error: e.message
        });
    }
};

// --- Handlers for each scenario ---

/**
 * SCENARIO 1: Extracts a message from an image's pixel data.
 */
function handleImageSteganography(imageDataUrl, password) {
    const canvas = new OffscreenCanvas(1, 1);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error("Could not create OffscreenCanvas context.");
    }
    const img = new Image();
    img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const { data } = imageData;

        let binaryMessage = '';
        // First, read 32 bits to get the message length
        for (let i = 0; i < 32 * 3; i++) {
            if ((i + 1) % 4 === 0) continue;
            binaryMessage += data[i] & 1;
        }
        const messageLength = parseInt(binaryMessage, 2);

        if (isNaN(messageLength) || messageLength <= 0 || messageLength > data.length * 4) {
             throw new Error("No valid message found or data is corrupted.");
        }

        binaryMessage = '';
        let dataIndex = 32 * 3;
        for (let i = 0; i < messageLength; i++) {
            if ((dataIndex + 1) % 4 === 0) {
                dataIndex++;
            }
            binaryMessage += data[dataIndex] & 1;
            dataIndex++;
        }
        
        let message = '';
        for (let i = 0; i < binaryMessage.length; i += 16) {
            const charCode = parseInt(binaryMessage.substring(i, i + 16), 2);
            message += String.fromCharCode(charCode);
        }

        let finalMessage = message;
        if (message.startsWith("enc::")) {
            if (!password) {
                throw new Error("This message is encrypted. A password is required for decoding.");
            }
            try {
                const parts = message.split('::');
                const salt = CryptoJS.enc.Hex.parse(parts[1]);
                const iv = CryptoJS.enc.Hex.parse(parts[2]);
                const encryptedText = parts[3];
                const key = getEncryptionKey(password, salt);
                const decrypted = CryptoJS.AES.decrypt(encryptedText, key, { iv });
                finalMessage = decrypted.toString(CryptoJS.enc.Utf8);
                if (!finalMessage) {
                    throw new Error("Decryption failed. Check your password.");
                }
            } catch (e) {
                 throw new Error("Decryption failed. Check your password.");
            }
        }
        
        self.postMessage({ message: finalMessage });
    };
    img.onerror = () => {
        throw new Error("Failed to load image for decoding.");
    };
    img.src = imageDataUrl;
}

/**
 * SCENARIO 2 & 3: Handles both full file decryption and extracting appended messages.
 */
async function handleFileProcessing(fileBuffer, password) {
    const textContent = arrayBufferToText(fileBuffer);

    const headerIndex = textContent.lastIndexOf(SECRET_HEADER);
    
    if (headerIndex !== -1) {
        // SCENARIO 3: Appended Message Found (File Cloak / Multimodal)
        const message = textContent.substring(headerIndex + SECRET_HEADER.length);

        if (message.startsWith("enc::")) {
            if (!password) {
                throw new Error("This message is encrypted. A password is required for decoding.");
            }
            try {
                const parts = message.split('::');
                const salt = CryptoJS.enc.Hex.parse(parts[1]);
                const iv = CryptoJS.enc.Hex.parse(parts[2]);
                const encryptedText = parts[3];
                const key = getEncryptionKey(password, salt);
                const decrypted = CryptoJS.AES.decrypt(encryptedText, key, { iv });
                const finalMessage = decrypted.toString(CryptoJS.enc.Utf8);
                 if (!finalMessage) {
                    throw new Error("Decryption failed. Check your password.");
                }
                self.postMessage({ message: finalMessage });
            } catch (e) {
                throw new Error("Decryption failed. Check your password.");
            }
        } else {
            // Not encrypted
            self.postMessage({ message });
        }
    } else {
        // SCENARIO 2: No Header, assume Full File Encryption (File Cryptor)
        if (!password) {
            throw new Error("This appears to be an encrypted file, but no password was provided.");
        }
        
        try {
            const hexContent = CryptoJS.enc.Utf16.parse(textContent);
            const hexString = CryptoJS.enc.Hex.stringify(hexContent);

            const salt = CryptoJS.enc.Hex.parse(hexString.substring(0, 32));
            const iv = CryptoJS.enc.Hex.parse(hexString.substring(32, 64));
            const encrypted = CryptoJS.enc.Base64.parse(arrayBufferToText(textToArrayBuffer(textContent.substring(48))));

            const key = getEncryptionKey(password, salt);
            const decrypted = CryptoJS.AES.decrypt({ ciphertext: encrypted }, key, { iv });

            const decryptedArrayBuffer = CryptoJS.lib.WordArray.create(decrypted.words, decrypted.sigBytes).toArrayBuffer();

            if (decryptedArrayBuffer.byteLength === 0) {
                 throw new Error(); // Trigger catch block
            }

            self.postMessage({ decryptedBlob: new Blob([decryptedArrayBuffer]) }, [decryptedArrayBuffer]);

        } catch (e) {
            throw new Error("Decryption failed. Please check your password and ensure the file is a valid encrypted file.");
        }
    }
}
