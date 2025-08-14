/**
 * @fileoverview Web Worker for encoding/encrypting files.
 * This script runs in a separate thread and communicates with the main
 * thread via messages. It's responsible for the computationally
 * intensive tasks of steganography and file encryption to avoid
 * freezing the UI.
 */

// --- Crypto ---
const SALT_LENGTH = 16; // 128 bits
const IV_LENGTH = 12; // 96 bits for GCM
const PBKDF2_ITERATIONS = 100000;
const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";

/**
 * Derives a key from a password using PBKDF2.
 * @param {string} password - The user's password.
 * @param {Uint8Array} salt - A random salt.
 * @returns {Promise<CryptoKey>} The derived cryptographic key.
 */
async function deriveKey(password, salt) {
    const encoder = new TextEncoder();
    const baseKey = await self.crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        { name: "PBKDF2" },
        false,
        ["deriveKey"]
    );
    return self.crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: salt,
            iterations: PBKDF2_ITERATIONS,
            hash: "SHA-256",
        },
        baseKey,
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
    );
}

/**
 * Encrypts a message using AES-GCM.
 * @param {string} message - The message to encrypt.
 * @param {string} password - The password for key derivation.
 * @returns {Promise<Uint8Array>} The encrypted data, including salt and IV.
 */
async function encryptMessage(message, password) {
    const salt = self.crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    const iv = self.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const key = await deriveKey(password, salt);
    const encoder = new TextEncoder();
    const encodedMessage = encoder.encode(message);

    const encryptedContent = await self.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        encodedMessage
    );

    const encryptedBuffer = new Uint8Array(salt.length + iv.length + encryptedContent.byteLength);
    encryptedBuffer.set(salt, 0);
    encryptedBuffer.set(iv, salt.length);
    encryptedBuffer.set(new Uint8Array(encryptedContent), salt.length + iv.length);

    return encryptedBuffer;
}


// --- Main Worker Logic ---
self.onmessage = async (event) => {
    const { imageDataUrl, message, password, fileBuffer } = event.data;

    try {
        let result;
        // Mode 1: Image Steganography
        if (imageDataUrl) {
            result = await handleImageSteganography(imageDataUrl, message, password);
        }
        // Mode 2: File Appending/Encryption
        else if (fileBuffer) {
            result = await handleFileEncryption(fileBuffer, message, password);
        } else {
            throw new Error("No image data or file buffer provided.");
        }
        self.postMessage(result, [result.encodedBlob.stream()]);

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};

/**
 * Hides a message in an image using the LSB technique.
 * @param {string} imageDataUrl - The source image as a data URL.
 * @param {string} message - The secret message.
 * @param {string} password - An optional password for encryption.
 * @returns {Promise<{encodedBlob: Blob}>} A promise that resolves with the new image Blob.
 */
async function handleImageSteganography(imageDataUrl, message, password) {
    let finalMessage = message;
    if (password) {
        const encrypted = await encryptMessage(message, password);
        finalMessage = `enc::${btoa(String.fromCharCode.apply(null, encrypted))}`;
    }

    const binaryMessage = toBinary(finalMessage);
    const originalBlob = await fetch(imageDataUrl).then(res => res.blob());
    const imageBitmap = await createImageBitmap(originalBlob);
    
    const canvas = new OffscreenCanvas(imageBitmap.width, imageBitmap.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imageBitmap, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const { data } = imageData;

    if (binaryMessage.length > data.length * 0.75) {
        throw new Error("Message is too long to be hidden in this image.");
    }
    
    // Embed the length of the message first
    const lengthBinary = binaryMessage.length.toString(2).padStart(32, '0');
    embed(data, lengthBinary, 0);
    // Embed the actual message
    embed(data, binaryMessage, 32);

    ctx.putImageData(imageData, 0, 0);
    const encodedBlob = await canvas.convertToBlob({ type: 'image/png' });

    return { encodedBlob };
}

/**
 * Encrypts a file or appends an encrypted message to a file.
 * @param {ArrayBuffer} fileBuffer - The source file's data.
 * @param {string | null} message - The secret message, or null to encrypt the whole file.
 * @param {string} password - The password for encryption.
 * @returns {Promise<{encodedBlob: Blob}>} A promise that resolves with the new file Blob.
 */
async function handleFileEncryption(fileBuffer, message, password) {
    if (!password) {
       // If appending a message, password is required for security.
       // If encrypting a file, password is required by definition.
       if (message) throw new Error("A password is required to cloak a message in a file.");
       else throw new Error("A password is required to encrypt a file.");
    }

    // If message is null, we are encrypting the whole file
    if (message === null) {
        const encryptedFile = await encryptMessage(btoa(String.fromCharCode.apply(null, new Uint8Array(fileBuffer))), password);
        return { encodedBlob: new Blob([encryptedFile]) };
    }
    
    // Otherwise, we are appending the encrypted message to the file
    const encryptedMessage = await encryptMessage(message, password);
    const headerEncoder = new TextEncoder();
    const headerBuffer = headerEncoder.encode(SECRET_HEADER);

    const combinedBuffer = new Uint8Array(fileBuffer.byteLength + headerBuffer.byteLength + encryptedMessage.byteLength);
    combinedBuffer.set(new Uint8Array(fileBuffer), 0);
    combinedBuffer.set(headerBuffer, fileBuffer.byteLength);
    combinedBuffer.set(encryptedMessage, fileBuffer.byteLength + headerBuffer.byteLength);

    return { encodedBlob: new Blob([combinedBuffer]) };
}


// --- Steganography Helpers ---

/**
 * Converts a string to its binary representation.
 * @param {string} string - The input string.
 * @returns {string} The binary string.
 */
function toBinary(string) {
    const encoder = new TextEncoder();
    const charCodes = encoder.encode(string);
    return Array.from(charCodes).map(code => code.toString(2).padStart(8, '0')).join('');
}


/**
 * Embeds a binary message into the image data.
 * @param {Uint8ClampedArray} data - The RGBA pixel data of the image.
 * @param {string} binaryMessage - The message in binary format.
 * @param {number} offset - The starting bit position for embedding.
 */
function embed(data, binaryMessage, offset) {
    let dataIndex = offset * 4 / 3; // Find the starting pixel component index
    for (let i = 0; i < binaryMessage.length; i++) {
        // Skip the alpha channel
        if ((dataIndex + 1) % 4 === 0) {
            dataIndex++;
        }
        // Modify the LSB
        data[dataIndex] = (data[dataIndex] & 0xFE) | parseInt(binaryMessage[i], 2);
        dataIndex++;
    }
}
