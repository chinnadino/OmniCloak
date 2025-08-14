/**
 * @fileoverview Web Worker for image steganography encoding.
 * This worker receives image data, a message, and an optional password,
 * then embeds the message into the image's pixel data using the LSB technique.
 */

// Import CryptoJS for encryption if a password is provided.
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

/**
 * Converts a string to its binary representation.
 * @param {string} str The input string.
 * @returns {string} The binary string.
 */
function textToBinary(str) {
    return str.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
}

self.onmessage = function (e) {
    try {
        let { imageData, message, password } = e.data;

        // 1. Add a length prefix and delimiter to the message to know when to stop decoding.
        const fullMessage = `${message.length}//${message}`;

        // 2. Encrypt the message if a password is provided.
        const messageToHide = password 
            ? CryptoJS.AES.encrypt(fullMessage, password).toString() 
            : fullMessage;
        
        // 3. Add a null-terminator to the message to hide.
        const binaryMessage = textToBinary(messageToHide) + "00000000";

        const data = imageData.data;
        const messageLength = binaryMessage.length;
        
        // Check if the message is too long for the image.
        if (messageLength > data.length) {
            postMessage({ error: "Message too long for this image." });
            return;
        }

        // 4. Embed the binary message into the image's LSBs.
        for (let i = 0, j = 0; i < data.length && j < messageLength; i++) {
            // Process only RGB channels, skip alpha channel.
            if ((i + 1) % 4 !== 0) {
                // Clear the least significant bit
                data[i] &= ~1;
                // Set the least significant bit to the message bit
                data[i] |= parseInt(binaryMessage[j], 2);
                j++;
            }
        }
        
        // 5. Post the modified image data back to the main thread.
        postMessage({ encodedImageData: imageData }, [imageData.data.buffer]);

    } catch (err) {
         postMessage({ error: err.message || "An unknown worker error occurred." });
    }
};
