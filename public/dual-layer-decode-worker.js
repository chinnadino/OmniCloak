
// A robust, self-contained web worker for DUAL-LAYER DECODING.
// It decrypts and extracts a message (either decoy or secret) from image data.
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

// --- HELPERS ---

// Converts a string of binary '0's and '1's into a UTF-8 string.
function binaryToText(binary) {
    if (!binary) return "";
    let text = "";
    // Process in 8-bit chunks
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        if (byte.length === 8) {
            text += String.fromCharCode(parseInt(byte, 2));
        }
    }
    return text;
}


// Converts a UTF-8 string into a string of binary '0's and '1's.
function textToBinary(text) {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
}


// Decrypts a message using AES. Returns null on failure.
const decrypt = (encryptedMessage, password) => {
    if (!password) {
        return encryptedMessage; // Not encrypted
    }
    try {
        const bytes = CryptoJS.AES.decrypt(encryptedMessage, password);
        const originalText = bytes.toString(CryptoJS.enc.Utf8);
        return originalText || null; // Return null if decryption results in an empty string (can indicate wrong password)
    } catch (e) {
        return null;
    }
};


// --- MAIN DECODE LOGIC ---

// Finds the starting position of a binary marker within image data.
function findMarker(data, markerBinary) {
    const markerLen = markerBinary.length;
    for (let i = 0; i <= data.length - (markerLen / 3) * 4; i++) {
        let extractedBinary = "";
        let match = true;
        for (let j = 0; j < markerLen; j++) {
            const pixelIndex = i + Math.floor(j / 3);
            const colorChannel = j % 3;
            const lsb = data[pixelIndex * 4 + colorChannel] & 1;
            extractedBinary += lsb;

            if (extractedBinary[j] !== markerBinary[j]) {
                match = false;
                break;
            }
        }
        if (match) {
            return i + Math.ceil(markerLen / 3); // Return pixel index after the marker
        }
    }
    return -1; // Marker not found
}

// Decodes a full message layer (password, length, message) from image data.
function decodeMessage(data, level, password) {
    const DECOY_MARKER = '[DECOY_MSG]';
    const SECRET_MARKER = '[SECRET_MSG]';

    const marker = level === 'decoy' ? DECOY_MARKER : SECRET_MARKER;
    const markerBinary = textToBinary(marker);
    const startPixel = findMarker(data, markerBinary);

    if (startPixel === -1) {
        throw new Error(`Could not find the ${marker} marker. The message may not exist or the image is corrupt.`);
    }

    const startIndex = startPixel * 4; // Convert pixel index to data array index

    // --- Extract Password ---
    const extractedPasswordBinary = [];
    for (let i = 0; i < 64 * 8; i++) { // Max 64 chars password
        const pixelIndex = startPixel + Math.floor(i / 3);
        const colorChannel = i % 3;
        extractedPasswordBinary.push(data[pixelIndex * 4 + colorChannel] & 1);
    }
    const embeddedPassword = binaryToText(extractedPasswordBinary.join('')).replace(/\0/g, '');


    // --- Validate Password ---
    // Note: We decrypt the actual message later, but this is a preliminary check.
    if (embeddedPassword !== (password || '')) {
         throw new Error("Incorrect password.");
    }

    // --- Extract Length ---
    const lengthStartIndex = startIndex + Math.ceil((64 * 8) / 3) * 4;
    const extractedLengthBinary = [];
    for (let i = 0; i < 32; i++) { // 32 bits for length
        const pixelIndex = startPixel + Math.floor((64 * 8 + i) / 3);
        const colorChannel = (64 * 8 + i) % 3;
        extractedLengthBinary.push(data[pixelIndex * 4 + colorChannel] & 1);
    }
    const messageLength = parseInt(extractedLengthBinary.join(''), 2);
    const messageBits = messageLength * 8;

    // --- Extract Message ---
    const messageStartIndex = lengthStartIndex + Math.ceil(32 / 3) * 4;
    const extractedMessageBinary = [];
    for (let i = 0; i < messageBits; i++) {
        const pixelIndex = startPixel + Math.floor((64 * 8 + 32 + i) / 3);
        const colorChannel = (64 * 8 + 32 + i) % 3;
        if ((pixelIndex * 4 + colorChannel) >= data.length) {
            throw new Error("Unexpected end of image data while extracting message.");
        }
        extractedMessageBinary.push(data[pixelIndex * 4 + colorChannel] & 1);
    }

    const encryptedMessage = binaryToText(extractedMessageBinary.join(''));
    const decryptedMessage = decrypt(encryptedMessage, password);

    if (decryptedMessage === null) {
        throw new Error('Decryption failed. This might be due to a wrong password or data corruption.');
    }

    return decryptedMessage;
}


// --- WORKER MESSAGE HANDLER ---
self.onmessage = function(e) {
    try {
        const { imageData, password, level } = e.data;
        const message = decodeMessage(imageData.data, level, password);
        self.postMessage({ level, message });
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};