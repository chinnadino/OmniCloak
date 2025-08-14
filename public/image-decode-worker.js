
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = function (e) {
    const { imageData, password } = e.data;
    const data = imageData.data;
    let binaryMessage = '';
    const EOM_MARKER = '</~EOM~/>';

    // Extract LSB from each color component
    for (let i = 0; i < data.length; i += 4) {
        for (let j = 0; j < 3; j++) {
            binaryMessage += (data[i + j] & 1).toString();
        }
    }

    function binaryToAscii(bin) {
        return bin.split(' ').map(elem => String.fromCharCode(parseInt(elem, 2))).join('');
    }

    try {
        let fullMessage = '';
        let extractedChars = '';

        for (let i = 0; i < binaryMessage.length; i += 8) {
            const byte = binaryMessage.slice(i, i + 8);
            if (byte.length < 8) break; // End of data
            extractedChars += String.fromCharCode(parseInt(byte, 2));

            // Check for EOM marker
            const eomIndex = extractedChars.indexOf(EOM_MARKER);
            if (eomIndex !== -1) {
                fullMessage = extractedChars.substring(0, eomIndex);
                break;
            }
        }
        
        if (!fullMessage && extractedChars.indexOf(EOM_MARKER) === -1) {
             throw new Error("No message found");
        }
        
        // At this point, fullMessage contains the complete raw data (either plaintext or ciphertext)
        const isEncrypted = fullMessage.startsWith('U2FsdGVkX1');

        if (isEncrypted) {
            if (!password) {
                throw new Error("Message is encrypted, but no password was provided.");
            }
            try {
                const bytes = CryptoJS.AES.decrypt(fullMessage, password);
                const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
                if (!decryptedMessage) {
                    throw new Error("Decryption failed. Incorrect password?");
                }
                self.postMessage({ message: decryptedMessage });
            } catch (err) {
                 throw new Error("Decryption failed. The password may be incorrect.");
            }
        } else {
             if (password) {
                // This case is ambiguous. The user might have forgotten they didn't use a password.
                // Or the encoding failed. For now, we assume it's not encrypted.
                // A more advanced implementation might try to decrypt and if it fails, return the raw message.
            }
            self.postMessage({ message: fullMessage });
        }

    } catch (error) {
        self.postMessage({ error: error.message || 'An unknown error occurred during decoding.' });
    }
};
