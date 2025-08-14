
// Decoder for Image Steganography (LSB)

// This makes the CryptoJS library available to the worker
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');


/**
 * Converts a UTF-8 string to a binary string.
 * @param {string} str The string to convert.
 * @returns {string} The binary representation of the string.
 */
function toBinary(str) {
    let binary = '';
    for (let i = 0; i < str.length; i++) {
        const charCode = str.charCodeAt(i);
        const binaryChar = charCode.toString(2).padStart(8, '0');
        binary += binaryChar;
    }
    return binary;
}


/**
 * Converts a binary string back to a UTF-8 string.
 * @param {string} bin The binary string to convert.
 * @returns {string} The resulting UTF-8 string.
 */
function fromBinary(bin) {
    let str = '';
    for (let i = 0; i < bin.length; i += 8) {
        const byte = bin.slice(i, i + 8);
        if (byte.length === 8) {
            str += String.fromCharCode(parseInt(byte, 2));
        }
    }
    return str;
}


/**
 * Decrypts a message using AES.
 * @param {string} ciphertext The message to decrypt.
 * @param {string} password The password to use for decryption.
 * @returns {string} The decrypted plaintext.
 * @throws {Error} If decryption fails.
 */
function decryptMessage(ciphertext, password) {
    try {
        const bytes = CryptoJS.AES.decrypt(ciphertext, password);
        const plaintext = bytes.toString(CryptoJS.enc.Utf8);
        if (!plaintext) {
            throw new Error(); // Throw if decryption results in an empty string (likely wrong password)
        }
        return plaintext;
    } catch (e) {
        // This error is caught and re-thrown to provide a more user-friendly message.
        throw new Error('decryption failed');
    }
}


/**
 * Main worker entry point.
 */
self.onmessage = function(e) {
    const { imageData, password } = e.data;
    const pixels = imageData.data; // This is a Uint8ClampedArray

    try {
        let binaryMessage = '';
        let bitIndex = 0;

        // The delimiter is "//" which is "0010111100101111" in binary
        const delimiterBinary = toBinary("//");
        let foundDelimiter = false;
        let lengthStr = '';
        let messageBinary = '';
        let messageLength = -1;

        // Loop through the pixels to extract bits
        for (let i = 0; i < pixels.length && (messageLength === -1 || messageBinary.length < messageLength); i++) {
            // We only care about R, G, B values, so skip every 4th value (alpha)
            if ((i + 1) % 4 === 0) continue;

            const lsb = pixels[i] & 1; // Get the least significant bit
            binaryMessage += lsb;

            // Stage 1: Find the delimiter
            if (!foundDelimiter) {
                 if (binaryMessage.endsWith(delimiterBinary)) {
                    foundDelimiter = true;
                    // The part before the delimiter is the length
                    lengthStr = fromBinary(binaryMessage.slice(0, -delimiterBinary.length));
                    if (isNaN(parseInt(lengthStr, 10))) {
                        throw new Error("No message found");
                    }
                    messageLength = parseInt(lengthStr, 10);
                    // Reset binaryMessage to start collecting the actual message
                    binaryMessage = ''; 
                }
            } else {
                // Stage 2: We've found the delimiter, now read the message itself
                if (binaryMessage.length === (messageLength * 8)) {
                    messageBinary = binaryMessage;
                    break; // Message fully extracted
                }
            }
        }
        
        if (!foundDelimiter || messageLength === -1) {
            throw new Error('No message found');
        }

        let decodedMessage = fromBinary(messageBinary);
        
        // If a password is provided, try to decrypt the message.
        if (password) {
            if (!decodedMessage.startsWith('U2FsdGVkX1')) {
                // This indicates the message was encoded without a password, but the user is trying to decode with one.
                throw new Error("Message was not encrypted, but a password was provided.");
            }
            decodedMessage = decryptMessage(decodedMessage, password);
        } else {
            // If no password, but the message appears encrypted, throw an error.
            if (decodedMessage.startsWith('U2FsdGVkX1')) {
                throw new Error('Message is encrypted, but no password was provided.');
            }
        }
        
        // Post the final, decoded message back to the main thread.
        self.postMessage({ message: decodedMessage });

    } catch (error) {
        // Post any errors back to the main thread.
        self.postMessage({ error: error.message });
    }
};
