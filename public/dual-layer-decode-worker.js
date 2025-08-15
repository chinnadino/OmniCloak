/**
 * This is a Web Worker for decoding messages from an image with two layers of steganography.
 * It's designed to be run in the background to avoid freezing the UI.
 *
 * It listens for a message containing:
 * - imageData: The ImageData object of the canvas to decode.
 * - password: The password for decryption (can be an empty string).
 * - level: Either 'decoy' or 'secret', specifying which message to extract.
 *
 * It will post back a message with either:
 * - { level, message }: The successfully extracted message.
 * - { error }: An error message if something went wrong.
 */
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

// --- Robust Binary/Text Conversion ---
const textToBinary = (text) => {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

const binaryToText = (binary) => {
    if (!binary || binary.length % 8 !== 0) {
        return ""; // Return empty string for invalid binary
    }
    const chars = [];
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        chars.push(String.fromCharCode(parseInt(byte, 2)));
    }
    return chars.join('');
};


const decodeMessage = (imageData, password, level) => {
    const marker = `[${level.toUpperCase()}_MSG]`;
    const data = imageData.data;
    const binaryData = [];

    // Extract LSBs from the image data
    for (let i = 0; i < data.length; i += 4) { // Iterate through pixels
        binaryData.push(data[i] & 1);     // Red LSB
        binaryData.push(data[i + 1] & 1); // Green LSB
        binaryData.push(data[i + 2] & 1); // Blue LSB
    }
    const binaryString = binaryData.join('');

    // 1. Find the marker
    const binaryMarker = textToBinary(marker);
    const markerIndex = binaryString.indexOf(binaryMarker);

    if (markerIndex === -1) {
        throw new Error(`The ${level} message marker was not found in the image.`);
    }

    let currentIndex = markerIndex + binaryMarker.length;

    // 2. Extract password length
    const passwordLengthBinary = binaryString.substr(currentIndex, 16);
    const passwordLength = parseInt(passwordLengthBinary, 2);
    currentIndex += 16;

    // 3. Extract password
    const passwordBinary = binaryString.substr(currentIndex, passwordLength * 8);
    const extractedPassword = binaryToText(passwordBinary);
    currentIndex += passwordLength * 8;

    // 4. Extract message length
    const messageLengthBinary = binaryString.substr(currentIndex, 32);
    const messageLength = parseInt(messageLengthBinary, 2);
    currentIndex += 32;

    // 5. Extract message
    const messageBinary = binaryString.substr(currentIndex, messageLength);
    const messageText = binaryToText(messageBinary);
    
    // 6. Decrypt if necessary (and if password matches)
    let finalMessage = messageText;

    if (extractedPassword) {
        // This message was encrypted
        if (password !== extractedPassword) {
            throw new Error("Incorrect password.");
        }
        // ONLY decrypt the SECRET level. The decoy is never encrypted.
        if (level === 'secret') {
            try {
                const bytes = CryptoJS.AES.decrypt(messageText, password);
                finalMessage = bytes.toString(CryptoJS.enc.Utf8);
                if (!finalMessage) {
                    throw new Error("Decryption error: The data may be corrupt or the key is wrong despite matching.");
                }
            } catch (e) {
                throw new Error("Decryption failed. The data might be corrupted.");
            }
        }
    } else if (password) {
        // Message was NOT encrypted, but user provided a password. This is an error.
        throw new Error("A password was provided, but the message was not encrypted.");
    }

    return finalMessage;
};

onmessage = (e) => {
    try {
        const { imageData, password, level } = e.data;
        if (!imageData || !level) {
            throw new Error("Worker received invalid data. imageData and level are required.");
        }
        const message = decodeMessage(imageData, password, level);
        postMessage({ level, message });
    } catch (error) {
        postMessage({ error: error.message });
    }
};
