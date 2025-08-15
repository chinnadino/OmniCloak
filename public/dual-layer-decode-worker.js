// public/dual-layer-decode-worker.js

// This worker is responsible for decoding the SECRET, ENCRYPTED message.

// Helper function to convert a string to its binary representation
const textToBinary = (str) => {
    return str.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

// Helper function to convert a binary string back to a text string
const binaryToText = (binary) => {
    const chars = [];
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        if (byte.length === 8) {
            chars.push(String.fromCharCode(parseInt(byte, 2)));
        }
    }
    return chars.join('');
};

const SECRET_MSG_MARKER = textToBinary('[SECRET_MSG]');
const MARKER_END = textToBinary('[END]');

onmessage = function(e) {
    try {
        const { imageData, password } = e.data;
        const { data, width, height } = imageData;
        
        let binaryStr = '';
        // The secret message is hidden in the *second* least significant bit (LSB)
        // of the blue channel.
        for (let i = 2; i < data.length; i += 4) { // Start at blue channel, skip alpha
             binaryStr += (data[i] & 2) >> 1; // Extract the second bit
        }

        const marker = password ? textToBinary(password) : SECRET_MSG_MARKER;

        const msgStartIndex = binaryStr.indexOf(marker);
        if (msgStartIndex === -1) {
            postMessage({ error: 'Secret message marker not found.' });
            return;
        }

        const dataStartIndex = msgStartIndex + marker.length;

        const lengthBinary = binaryStr.substring(dataStartIndex, dataStartIndex + 32);
        const messageLength = parseInt(lengthBinary, 2);

        const messageStartIndex = dataStartIndex + 32;
        const messageEndIndex = messageStartIndex + messageLength * 8;
        const messageBinary = binaryStr.substring(messageStartIndex, messageEndIndex);

        let message = binaryToText(messageBinary);
        
        // The presence of a password implies the message was encrypted.
        // For this worker, we assume if a password is given, we must decrypt.
        // The UI should prevent calling this without a password if one is expected.
        if (password) {
            // Import CryptoJS - it's not available by default in workers
            importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js');
            try {
                const bytes = CryptoJS.AES.decrypt(message, password);
                const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
                if (!decryptedMessage) {
                   postMessage({ error: 'Incorrect password' });
                   return;
                }
                message = decryptedMessage;
            } catch (err) {
                 postMessage({ error: 'Decryption failed. The password may be incorrect.' });
                 return;
            }
        }


        postMessage({ message });

    } catch (error) {
        postMessage({ error: error.message || 'An unknown error occurred during secret decoding.' });
    }
};
