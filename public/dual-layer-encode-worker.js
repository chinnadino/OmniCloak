
// A robust, self-contained web worker for DUAL-LAYER ENCODING.
// It embeds two layers of messages (decoy and secret) into an image.
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

// --- HELPERS ---

// Converts a UTF-8 string into a string of binary '0's and '1's.
function textToBinary(text) {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
}

// Encrypts a message using AES.
const encrypt = (message, password) => {
    if (!password) {
        return message; // Don't encrypt if no password
    }
    return CryptoJS.AES.encrypt(message, password).toString();
};


// --- MAIN ENCODE LOGIC ---

// Embeds a full message layer (marker, password, length, message) into image data starting at a given offset.
function encodeMessage(data, message, password, marker, offset = 0) {
    const encryptedMessage = encrypt(message, password);

    const markerBinary = textToBinary(marker);
    const passwordBinary = textToBinary((password || '').padEnd(64, '\0')); // Pad to 64 chars
    const lengthBinary = encryptedMessage.length.toString(2).padStart(32, '0');
    const messageBinary = textToBinary(encryptedMessage);

    const fullBinary = markerBinary + passwordBinary + lengthBinary + messageBinary;

    if (fullBinary.length > (data.length - offset * 4) * 3 / 8) {
        throw new Error(`Message layer "${marker}" is too long for the remaining image space.`);
    }

    let bitIndex = 0;
    for (const bit of fullBinary) {
        const pixelIndex = offset + Math.floor(bitIndex / 3);
        const colorChannel = bitIndex % 3; // R=0, G=1, B=2

        const pixelDataIndex = pixelIndex * 4 + colorChannel;
        data[pixelDataIndex] = (data[pixelDataIndex] & 0xFE) | parseInt(bit, 10);
        bitIndex++;
    }

    // Return the new pixel offset for the next message
    const endOffset = offset + Math.ceil(bitIndex / 3);
    return endOffset;
}


// --- WORKER MESSAGE HANDLER ---
self.onmessage = function(e) {
    try {
        const { imageData, decoyMessage, secretMessage, decoyPassword, secretPassword } = e.data;
        const data = imageData.data;

        // Step 1: Encode the decoy message, starting at the beginning (offset 0)
        const secretMessageOffset = encodeMessage(data, decoyMessage, decoyPassword, '[DECOY_MSG]', 0);

        // Step 2: Encode the secret message, starting where the decoy message finished
        encodeMessage(data, secretMessage, secretPassword, '[SECRET_MSG]', secretMessageOffset + 1); // +1 for a small buffer

        self.postMessage({ encodedImageData: imageData });
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};