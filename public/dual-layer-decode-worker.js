
// A robust LSB steganography worker for dual-layer decoding.

// --- UTILITY FUNCTIONS ---

// Converts a binary string to a text string.
function binaryToText(binary) {
    const chars = [];
    for (let i = 0; i < binary.length; i += 8) {
        chars.push(String.fromCharCode(parseInt(binary.substring(i, i + 8), 2)));
    }
    return chars.join('');
}

// Decrypts a message with a password using a simple XOR cipher.
function xorDecrypt(encryptedMessage, password) {
    if (!password) return encryptedMessage;
    let decrypted = '';
    for (let i = 0; i < encryptedMessage.length; i++) {
        const encryptedChar = encryptedMessage.charCodeAt(i);
        const passwordChar = password.charCodeAt(i % password.length);
        decrypted += String.fromCharCode(encryptedChar ^ passwordChar);
    }
    return decrypted;
}

// Extracts a specific number of bits from the image data starting at a given position.
function extractBits(data, startBit, count) {
    let bits = '';
    for (let i = 0; i < count; i++) {
        const bitIndex = startBit + i;
        const pixelIndex = Math.floor(bitIndex / 3);
        const componentIndex = bitIndex % 3;
        const dataIndex = pixelIndex * 4 + componentIndex;
        bits += (data[dataIndex] & 1).toString();
    }
    return bits;
}


// --- CORE DECODING LOGIC ---

/**
 * Finds and decodes a message from the imageData.
 * @param {ImageData} imageData - The pixel data of the image.
 * @param {string} password - The password to decrypt the message.
 * @param {string} marker - The unique marker to search for.
 * @returns {object} An object containing the decoded message and the next bit position.
 */
function decodeMessage(imageData, password, marker) {
    const data = imageData.data;
    const markerBinary = textToBinary(marker);
    const markerLength = markerBinary.length;
    let bitIndex = 0;

    // Search for the marker
    while (bitIndex <= data.length * 8 - markerLength) {
        const currentBits = extractBits(data, bitIndex, markerLength);
        if (currentBits === markerBinary) {
            // Marker found, now decode the rest of the data
            let currentPosition = bitIndex + markerLength;

            // 1. Extract password length (16 bits) and password
            const passLengthBinary = extractBits(data, currentPosition, 16);
            const passLength = parseInt(passLengthBinary, 2);
            currentPosition += 16;
            
            const passBinary = extractBits(data, currentPosition, passLength);
            const storedPassword = binaryToText(passBinary);
            currentPosition += passLength;

            // 2. Check if the provided password matches
            if (storedPassword !== password) {
                // Return null message but continue searching from the next bit
                bitIndex++;
                continue; 
            }

            // 3. Extract message length (32 bits) and message
            const messageLengthBinary = extractBits(data, currentPosition, 32);
            const messageLength = parseInt(messageLengthBinary, 2);
            currentPosition += 32;

            const messageBinary = extractBits(data, currentPosition, messageLength);
            const encryptedMessage = binaryToText(messageBinary);
            currentPosition += messageLength;

            // 4. Decrypt and return the message
            const message = xorDecrypt(encryptedMessage, password);
            return { message, nextBit: currentPosition };
        }
        bitIndex++;
    }
    
    // If we get here, the marker was not found at all
    return { message: null, nextBit: -1 };
}


self.onmessage = function(e) {
    try {
        const { imageData, password, level } = e.data;

        if (level === 'decoy') {
            const { message } = decodeMessage(imageData, password, '[DECOY_MSG]');
            if (message === null) {
                 throw new Error('Decoy message not found or password incorrect.');
            }
            self.postMessage({ level, message });

        } else if (level === 'secret') {
            // To find the secret message, we first have to find and skip over the decoy message.
            const decoyResult = decodeMessage(imageData, decoyPassword, '[DECOY_MSG]');
            const { message } = decodeMessage(imageData, password, '[SECRET_MSG]');
            
             if (message === null) {
                 throw new Error('Secret message not found or password incorrect.');
            }
            self.postMessage({ level, message });
        } else {
             throw new Error('Invalid decoding level specified.');
        }

    } catch (error) {
        self.postMessage({ error: error.message });
    }
};

    