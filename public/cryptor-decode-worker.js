importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";

self.onmessage = async (event) => {
    const { fileBuffer, password } = event.data;

    try {
        if (!fileBuffer) {
            throw new Error("No file data provided for decryption.");
        }
        if (!password) {
            throw new Error("A password is required to decrypt the file.");
        }
        
        const view = new Uint8Array(fileBuffer);
        const fileContentStr = new TextDecoder("latin1").decode(view); // Use latin1 for binary data
        
        const headerIndex = fileContentStr.lastIndexOf(SECRET_HEADER);
        if (headerIndex === -1) {
            throw new Error("Decryption failed. This does not appear to be a file encrypted by this tool.");
        }

        const ciphertext = fileContentStr.substring(headerIndex + SECRET_HEADER.length);

        if (!ciphertext) {
            throw new Error("Decryption failed. The encrypted data block is missing.");
        }
        
        const decryptedBytes = CryptoJS.AES.decrypt(ciphertext, password);
        const decryptedArrayBuffer = new Uint8Array(decryptedBytes.words.length * 4);
        for (let i = 0; i < decryptedBytes.words.length; i++) {
            const word = decryptedBytes.words[i];
            decryptedArrayBuffer[i * 4] = (word >> 24) & 0xff;
            decryptedArrayBuffer[i * 4 + 1] = (word >> 16) & 0xff;
            decryptedArrayBuffer[i * 4 + 2] = (word >> 8) & 0xff;
            decryptedArrayBuffer[i * 4 + 3] = word & 0xff;
        }

        // Find the original content by slicing off the marker and ciphertext
        const originalFileBuffer = fileBuffer.slice(0, headerIndex);

        if (originalFileBuffer.byteLength === 0) {
            throw new Error("Decryption failed. Original file content is missing.");
        }

        // The decrypted content is actually the original file.
        // We're just using the header as a check.
        // In "Cryptor", the entire file is the "message"
        const finalBlob = new Blob([originalFileBuffer]);
        
        self.postMessage({ decryptedBlob: finalBlob });

    } catch (e) {
        self.postMessage({ error: e instanceof Error ? e.message : 'An unknown decryption error occurred.' });
    }
};
