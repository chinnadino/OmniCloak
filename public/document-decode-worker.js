
// This is the decoding worker for the Document Cloak tool.

self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = (event) => {
    try {
        const { fileBuffer, password } = event.data;
        const view = new Uint8Array(fileBuffer);
        const marker = new TextEncoder().encode('---BEGIN-SECRET---');

        let markerIndex = -1;
        for (let i = view.length - marker.length - 1; i >= 0; i--) {
            let found = true;
            for (let j = 0; j < marker.length; j++) {
                if (view[i + j] !== marker[j]) {
                    found = false;
                    break;
                }
            }
            if (found) {
                markerIndex = i;
                break;
            }
        }
        
        if (markerIndex === -1) {
            throw new Error('No secret message found in this file.');
        }

        const secretSlice = view.slice(markerIndex + marker.length);
        let message = new TextDecoder().decode(secretSlice);

        // Check if the message is encrypted
        if (message.startsWith('U2FsdGVkX1')) { 
             if (!password) {
                throw new Error('Message is encrypted, but no password was provided.');
            }
            try {
                const decryptedBytes = CryptoJS.AES.decrypt(message, password);
                const decryptedMessage = decryptedBytes.toString(CryptoJS.enc.Utf8);
                
                if (!decryptedMessage) {
                     throw new Error('Decryption failed. Please check your password.');
                }
                message = decryptedMessage;

            } catch (e) {
                 throw new Error('Decryption failed. Please check your password.');
            }
        }

        self.postMessage({ message });

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
