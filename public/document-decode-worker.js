
// public/document-decode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";

onmessage = (event) => {
    try {
        const { fileBuffer, password } = event.data;
        const fileView = new Uint8Array(fileBuffer);

        // Find the start of our secret message
        const header = new TextEncoder().encode(SECRET_HEADER);
        let headerIndex = -1;
        for (let i = fileView.length - header.length; i >= 0; i--) {
            let found = true;
            for (let j = 0; j < header.length; j++) {
                if (fileView[i + j] !== header[j]) {
                    found = false;
                    break;
                }
            }
            if (found) {
                headerIndex = i;
                break;
            }
        }

        if (headerIndex === -1) {
            throw new Error("No secret message found in this file.");
        }

        const messageData = new TextDecoder().decode(fileView.subarray(headerIndex + header.length));

        // Attempt to parse the JSON. If it fails, it's not a structure we recognize.
        let parsedMessage;
        try {
            parsedMessage = JSON.parse(messageData);
        } catch (e) {
            throw new Error("Could not parse the hidden message structure.");
        }

        const { encrypted, isEncrypted } = parsedMessage;

        if (isEncrypted) {
            if (!password) {
                throw new Error("This message is encrypted. A password is required to decode it.");
            }
            try {
                const decryptedBytes = CryptoJS.AES.decrypt(encrypted, password);
                const decryptedMessage = decryptedBytes.toString(CryptoJS.enc.Utf8);
                if (!decryptedMessage) {
                    throw new Error(); // Will be caught by the catch block
                }
                postMessage({ message: decryptedMessage });
            } catch (e) {
                throw new Error("Decryption failed. Please check your password.");
            }
        } else {
            // It's not encrypted, just return the plain message
            postMessage({ message: encrypted });
        }

    } catch (error) {
        postMessage({ error: error.message });
    }
};

    