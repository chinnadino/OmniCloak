
// In a Web Worker
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

const EOM_MARKER = '</~EOM~/>';

self.onmessage = function (e) {
    const { imageData, password } = e.data;
    const pixels = imageData.data;

    try {
        let binaryString = "";
        // Read LSB of each color channel
        for (let i = 0; i < pixels.length; i++) {
            if ((i + 1) % 4 !== 0) { // Skip alpha channel
                binaryString += (pixels[i] & 1).toString();
            }
        }

        // Convert binary string to ASCII
        let message = "";
        for (let i = 0; i < binaryString.length; i += 8) {
            const byte = binaryString.slice(i, i + 8);
            if (byte.length === 8) {
                message += String.fromCharCode(parseInt(byte, 2));
            }
        }
        
        // Find EOM marker
        const eomIndex = message.indexOf(EOM_MARKER);
        if (eomIndex === -1) {
            postMessage({ error: 'No hidden message found in this image.' });
            return;
        }

        let hiddenData = message.substring(0, eomIndex);
        
        // Handle decryption if password is provided
        if (password) {
             try {
                const bytes = CryptoJS.AES.decrypt(hiddenData, password);
                const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);

                if (!decryptedMessage) {
                    // This block executes if decryption succeeds but results in an empty string,
                    // which is the most reliable way to check for a wrong password with CryptoJS.
                    postMessage({ error: 'Incorrect password' });
                    return;
                }
                postMessage({ message: decryptedMessage });
            } catch (err) {
                // This catches other potential errors during decryption, though the check above is more common.
                postMessage({ error: 'Incorrect password' });
            }
        } else {
            // No password provided, check if the message is encrypted
            if (hiddenData.startsWith('U2FsdGVkX1')) {
                postMessage({ error: 'A password is required to decode this message.' });
                return;
            }
            // If not encrypted, return the plaintext message
            postMessage({ message: hiddenData });
        }

    } catch (err) {
        postMessage({ error: 'An unexpected error occurred during decoding.' });
    }
};
