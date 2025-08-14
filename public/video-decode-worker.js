// public/video-decode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

const DELIMITER = new Uint8Array([222, 173, 190, 239, 186, 173, 240, 13, 202, 254, 208, 13, 19, 55, 190, 239]); // 0xDEADBEEFBAADF00DCAFED00D1337BEEF

function findDelimiter(fileBytes) {
    for (let i = fileBytes.length - DELIMITER.length; i >= 0; i--) {
        let found = true;
        for (let j = 0; j < DELIMITER.length; j++) {
            if (fileBytes[i + j] !== DELIMITER[j]) {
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
    const fileBytes = new Uint8Array(fileBuffer);

    try {
        const delimiterIndex = findDelimiter(fileBytes);

        if (delimiterIndex === -1) {
            throw new Error("No secret message found");
        }

        const encryptedDataBytes = fileBytes.slice(delimiterIndex + DELIMITER.length);
        const encryptedDataStr = new TextDecoder().decode(encryptedDataBytes);

        // Data is encrypted, requires password
        if (encryptedDataStr.startsWith('U2FsdGVkX1')) {
            if (!password) {
                throw new Error("password is required");
            }
            
            const decrypted = CryptoJS.AES.decrypt(encryptedDataStr, password);
            
            if (!decrypted || !decrypted.sigBytes || decrypted.sigBytes <= 0) {
                 throw new Error("decryption failed");
            }
            
            const message = decrypted.toString(CryptoJS.enc.Utf8);
            if (!message) {
                 throw new Error("decryption failed");
            }
            self.postMessage({ message });

        } else { // Data is not encrypted
             if (password) {
                // This case is ambiguous. The user provided a password, but the data isn't encrypted.
                // Treat it as if there's no message to avoid confusion.
                 throw new Error("No secret message found");
            }
            const message = encryptedDataStr;
            self.postMessage({ message });
        }

    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
