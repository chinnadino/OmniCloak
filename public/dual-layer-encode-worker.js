/**
 * @fileoverview A web worker for encoding two messages into an image using steganography.
 * This creates a "dual-layer" image with a decoy message and a secret message.
 */

// We need to import CryptoJS for encryption if a password is provided.
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');


// --- Helper Functions ---

/**
 * Converts a string of text into a binary string (e.g., "hi" -> "0110100001101001").
 * @param {string} text - The input text.
 * @returns {string} The binary representation of the text.
 */
const textToBinary = (text) => {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

/**
 * Encrypts a message using AES with a given password.
 * @param {string} message - The message to encrypt.
 * @param {string} password - The password to use for encryption.
 * @returns {string} The encrypted message as a string.
 */
const encryptMessage = (message, password) => {
    return CryptoJS.AES.encrypt(message, password).toString();
};


/**
 * Embeds a single message layer into the image data.
 * @param {ImageData} imageData - The pixel data of the source image.
 * @param {string} message - The message to hide.
 * @param {string} password - The password for encryption (can be empty).
 * @param {string} level - The message level ('decoy' or 'secret').
 * @param {number} startBit - The starting bit position in the image data to begin writing.
 * @returns {{encodedImageData: ImageData, nextAvailableBit: number}} - The modified image data and the next available bit.
 */
const encodeMessage = (imageData, message, password, level, startBit) => {
    const data = imageData.data;
    const marker = `[${level.toUpperCase()}_MSG]`;
    const encryptedMessage = password ? encryptMessage(message, password) : message;

    // 1. Create the full data string to embed
    const passwordBinary = textToBinary(password);
    const passwordLengthBinary = passwordBinary.length.toString(2).padStart(16, '0'); // Store pw length in 16 bits (max 65535 chars)

    const messageBinary = textToBinary(encryptedMessage);
    const messageLengthBinary = messageBinary.length.toString(2).padStart(32, '0'); // Store msg length in 32 bits

    const markerBinary = textToBinary(marker);
    const fullBinaryString = markerBinary + passwordLengthBinary + passwordBinary + messageLengthBinary + messageBinary;

    // 2. Check for capacity
    const requiredBits = fullBinaryString.length;
    const availableBits = (data.length / 4 * 3);
    if (requiredBits > (availableBits - startBit)) {
        throw new Error(`Message (${level}) is too long for the remaining space in this image.`);
    }

    // 3. Embed the data
    let dataIndex = startBit;
    for (let i = 0; i < fullBinaryString.length; i++) {
        const bit = fullBinaryString[i];
        
        // Find the correct pixel and color channel (R, G, or B)
        const pixelIndex = Math.floor(dataIndex / 3) * 4;
        const channelIndex = dataIndex % 3;
        
        // Modify the least significant bit (LSB)
        const originalValue = data[pixelIndex + channelIndex];
        const newValue = (originalValue & 0b11111110) | parseInt(bit, 2);
        data[pixelIndex + channelIndex] = newValue;
        
        dataIndex++;
    }

    return { encodedImageData: imageData, nextAvailableBit: dataIndex };
};


// --- Worker Main Logic ---

self.onmessage = (e) => {
    const { imageData, decoyMessage, secretMessage, decoyPassword, secretPassword } = e.data;

    try {
        // Step 1: Encode the decoy message starting from the beginning of the image.
        const decoyResult = encodeMessage(
            imageData,
            decoyMessage,
            decoyPassword,
            'decoy',
            0 // Start at bit 0
        );

        // Step 2: Encode the secret message, starting right after the decoy message ends.
        // CRUCIAL: Use the image data from the *decoy result* as the input for this step.
        const finalResult = encodeMessage(
            decoyResult.encodedImageData, // Use the modified image data
            secretMessage,
            secretPassword,
            'secret',
            decoyResult.nextAvailableBit // Start where the decoy left off
        );

        // Send the final, doubly-encoded image data back to the main thread.
        self.postMessage({ encodedImageData: finalResult.encodedImageData }, [finalResult.encodedImageData.data.buffer]);

    } catch (error) {
        // If anything goes wrong, send an error message back.
        self.postMessage({ error: error.message });
    }
};
