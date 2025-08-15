
// A more robust LSB steganography worker for dual-layer encoding.
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');


// --- UTILITY FUNCTIONS ---

const stringToBits = (str) => {
    let bits = [];
    for (let i = 0; i < str.length; i++) {
        let charCode = str.charCodeAt(i);
        // Get 8 bits for each character
        for (let j = 7; j >= 0; j--) {
            bits.push((charCode >> j) & 1);
        }
    }
    return bits;
};

// --- CORE ENCODING LOGIC ---

/**
 * Embeds a full message payload into image data.
 * @param {ImageData} imageData - The source image data to modify.
 * @param {string} marker - A unique string marker for the message layer (e.g., '[DECOY_MSG]').
 * @param {string} message - The secret message to hide.
 * @param {string} password - The password for encryption (can be empty).
 * @returns {ImageData} The modified image data with the message embedded.
 */
const encodeMessage = (imageData, marker, message, password) => {
    const data = imageData.data;
    const capacity = data.length / 4 * 3; // Total bits available (3 per pixel)

    // Encrypt the message if a password is provided
    const finalMessage = password ? CryptoJS.AES.encrypt(message, password).toString() : message;
    
    // Create the full payload to embed
    const markerBits = stringToBits(marker);
    const passwordBits = stringToBits(password);
    const passwordLengthBits = stringToBits(String.fromCharCode(password.length)); // Store length as a character
    const messageBits = stringToBits(finalMessage);
    const messageLengthBits = stringToBits(String.fromCharCode(finalMessage.length >> 24, finalMessage.length >> 16, finalMessage.length >> 8, finalMessage.length)); // 32-bit length
    
    const payloadBits = [
        ...markerBits,
        ...passwordLengthBits,
        ...passwordBits,
        ...messageLengthBits,
        ...messageBits
    ];

    if (payloadBits.length > capacity) {
        throw new Error(`Message is too long to hide in this image. Required: ${payloadBits.length} bits, Available: ${capacity} bits.`);
    }

    // Embed the payload bits into the image data
    let bitIndex = 0;
    for (let i = 0; i < data.length && bitIndex < payloadBits.length; i++) {
        if ((i + 1) % 4 !== 0) { // Skip the alpha channel
            // Modify the least significant bit (LSB)
            data[i] = (data[i] & 0xFE) | payloadBits[bitIndex];
            bitIndex++;
        }
    }
    
    return imageData;
};


// --- WEB WORKER LOGIC ---

self.onmessage = (event) => {
    const {
        imageData,
        decoyMessage,
        secretMessage,
        decoyPassword,
        secretPassword
    } = event.data;

    try {
        // Step 1: Encode the decoy message into the original image data.
        const decoyEncodedImageData = encodeMessage(
            imageData,
            '[DECOY_MSG]',
            decoyMessage,
            decoyPassword
        );

        // Step 2: Encode the secret message into the *result* of the first encoding.
        // This creates the second layer.
        const finalEncodedImageData = encodeMessage(
            decoyEncodedImageData,
            '[SECRET_MSG]',
            secretMessage,
            secretPassword
        );

        // Send the final result back to the main thread
        self.postMessage({ encodedImageData: finalEncodedImageData }, [finalEncodedImageData.data.buffer]);

    } catch (e) {
        // If any error occurs (e.g., message too long), send an error message back.
        self.postMessage({ error: e.message });
    }
};
