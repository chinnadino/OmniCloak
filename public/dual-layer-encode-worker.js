
// A robust LSB steganography worker for dual-layer encoding.

// --- UTILITY FUNCTIONS ---

// Converts a string to an array of its character codes' binary representations.
function textToBinary(text) {
    return text.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');
}

// Encrypts a message with a password using a simple XOR cipher.
// Note: This is not cryptographically secure, but serves as a deterrent.
function xorEncrypt(message, password) {
    if (!password) return message;
    let encrypted = '';
    for (let i = 0; i < message.length; i++) {
        const messageChar = message.charCodeAt(i);
        const passwordChar = password.charCodeAt(i % password.length);
        encrypted += String.fromCharCode(messageChar ^ passwordChar);
    }
    return encrypted;
}


// --- CORE ENCODING LOGIC ---

/**
 * Embeds a message into the imageData.
 * @param {ImageData} imageData - The pixel data of the image.
 * @param {string} message - The message to hide.
 * @param {string} password - The password to encrypt the message.
 * @param {string} marker - A unique string to mark the start of the data.
 * @param {number} startBit - The bit position to start writing from.
 * @returns {number} The next available bit position after writing.
 */
function encodeMessage(imageData, message, password, marker, startBit) {
    const data = imageData.data;
    const encryptedMessage = xorEncrypt(message, password);

    // Combine all data to be hidden: marker, password length, password, message length, message
    const passwordBinary = textToBinary(password);
    const messageBinary = textToBinary(encryptedMessage);

    const passwordLengthBinary = passwordBinary.length.toString(2).padStart(16, '0'); // 16 bits for password length
    const messageLengthBinary = messageBinary.length.toString(2).padStart(32, '0'); // 32 bits for message length
    const markerBinary = textToBinary(marker);

    const binaryData = markerBinary + passwordLengthBinary + passwordBinary + messageLengthBinary + messageBinary;
    
    if (binaryData.length + startBit > data.length * 8) {
        throw new Error('Message and password are too long for this image.');
    }

    let bitIndex = startBit;
    for (let i = 0; i < binaryData.length; i++) {
        const pixelIndex = Math.floor(bitIndex / 3); // 3 bits per pixel (RGB)
        const componentIndex = bitIndex % 3; // R=0, G=1, B=2
        const dataIndex = pixelIndex * 4 + componentIndex;

        // Clear the LSB and set it to the new bit
        data[dataIndex] = (data[dataIndex] & 0xFE) | parseInt(binaryData[i], 2);
        bitIndex++;
    }
    
    return bitIndex; // Return the next free bit
}


self.onmessage = function(e) {
    try {
        const { imageData, decoyMessage, secretMessage, decoyPassword, secretPassword } = e.data;
        
        // --- DECOY ENCODING ---
        const decoyMarker = '[DECOY_MSG]';
        const nextBit = encodeMessage(imageData, decoyMessage, decoyPassword, decoyMarker, 0);

        // --- SECRET ENCODING ---
        // The secret message is encoded *after* the decoy message in the same image data.
        const secretMarker = '[SECRET_MSG]';
        encodeMessage(imageData, secretMessage, secretPassword, secretMarker, nextBit);

        self.postMessage({ encodedImageData: imageData }, [imageData.data.buffer]);
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};


    