// public/document-decode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

const DELIMITER = new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF, 0xBA, 0xAD, 0xF0, 0x0D, 0xCA, 0xFE, 0xD0, 0x0D, 0x13, 0x37, 0xBE, 0xEF]);

function findDelimiter(data) {
    for (let i = data.length - DELIMITER.length; i >= 0; i--) {
        let found = true;
        for (let j = 0; j < DELIMITER.length; j++) {
            if (data[i + j] !== DELIMITER[j]) {
                found = false;
                break;
            }
        }
        if (found) {
            return i;
        }
    }
    return -1;
}

self.onmessage = (event) => {
    const { fileBuffer, password } = event.data;
    const data = new Uint8Array(fileBuffer);
    
    try {
        const delimiterIndex = findDelimiter(data);

        if (delimiterIndex === -1) {
            throw new Error("No secret message found");
        }

        const encryptedMessageBuffer = data.slice(delimiterIndex + DELIMITER.length);
        const encryptedMessage = new TextDecoder().decode(encryptedMessageBuffer);

        // **NEW LOGIC START**
        const isEncrypted = encryptedMessage.startsWith('U2FsdGVkX1');

        if (isEncrypted && !password) {
            throw new Error("password is required");
        }

        if (!isEncrypted) {
            // It's plaintext, return directly
            self.postMessage({ message: encryptedMessage });
            return;
        }
        
        // At this point, we know it's encrypted and a password was provided.
        // Now, we can attempt decryption.
        const bytes = CryptoJS.AES.decrypt(encryptedMessage, password);
        const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
        
        if (!decryptedMessage) {
            // This happens if the password is wrong
            throw new Error("decryption failed");
        }

        self.postMessage({ message: decryptedMessage });
        // **NEW LOGIC END**

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
