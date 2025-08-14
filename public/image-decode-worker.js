importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

self.onmessage = async (event) => {
    const { imageDataUrl, password } = event.data;

    try {
        if (!imageDataUrl) {
            throw new Error("No image data provided.");
        }

        const response = await fetch(imageDataUrl);
        const blob = await response.blob();
        const imageBitmap = await createImageBitmap(blob);

        const canvas = new OffscreenCanvas(imageBitmap.width, imageBitmap.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error('Could not get OffscreenCanvas context');
        }
        ctx.drawImage(imageBitmap, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        let binaryMessage = '';
        for (let i = 0; i < data.length; i += 4) {
            for (let j = 0; j < 3; j++) {
                const lsb = data[i + j] & 1;
                binaryMessage += lsb;
            }
        }

        let message = '';
        for (let i = 0; i < binaryMessage.length; i += 8) {
            const byte = binaryMessage.slice(i, i + 8);
            if (byte.length === 8) {
                const charCode = parseInt(byte, 2);
                if (charCode === 0) break; // Null terminator
                message += String.fromCharCode(charCode);
            }
        }

        if (!message) {
            throw new Error("No message found in image.");
        }

        let finalMessage = message;
        let wasDecrypted = false;
        
        // Try to decrypt if password is provided
        if (password) {
            try {
                const decryptedBytes = CryptoJS.AES.decrypt(message, password);
                const decryptedMessage = decryptedBytes.toString(CryptoJS.enc.Utf8);
                if (decryptedMessage) {
                    finalMessage = decryptedMessage;
                    wasDecrypted = true;
                } else {
                    // Decryption resulted in an empty string, might be wrong password
                     throw new Error("Decryption failed. Please check your password.");
                }
            } catch (e) {
                 throw new Error("Decryption failed. Please check your password.");
            }
        } else {
            // If no password, check if the message looks like a Base64 string (potential ciphertext)
            try {
                // A simple check: if it's valid base64 and has common ciphertext markers, it's likely encrypted.
                 if (btoa(atob(message)) === message && (message.startsWith("U2FsdGVk") || message.includes("=="))) {
                    throw new Error("This message appears to be encrypted. A password is required for decoding.");
                }
            } catch (e) {
                // Not a valid base64 string, so it's likely plaintext. Do nothing.
                if (e instanceof Error && e.message.includes("encrypted")) {
                    throw e; // re-throw our specific error
                }
            }
        }

        self.postMessage({ message: finalMessage });

    } catch (e) {
        self.postMessage({ error: e instanceof Error ? e.message : 'An unknown decoding error occurred.' });
    }
};
