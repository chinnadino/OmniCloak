importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";

self.onmessage = async (event) => {
    const { fileBuffer, password } = event.data;

    try {
        if (!fileBuffer) {
            throw new Error("No file provided for encryption.");
        }
        if (!password) {
            throw new Error("A password is required to encrypt the file.");
        }
        
        // For the cryptor, the "message" *is* the file content.
        // We are just appending a header to a new encrypted blob.
        const wordArray = CryptoJS.lib.WordArray.create(fileBuffer);
        const encrypted = CryptoJS.AES.encrypt(wordArray, password).toString();

        const headerBuffer = new TextEncoder().encode(SECRET_HEADER);
        const encryptedMessageBuffer = new TextEncoder().encode(encrypted);

        const combinedBuffer = new Uint8Array(fileBuffer.byteLength + headerBuffer.byteLength + encryptedMessageBuffer.byteLength);
        combinedBuffer.set(new Uint8Array(fileBuffer), 0);
        combinedBuffer.set(headerBuffer, fileBuffer.byteLength);
        combinedBuffer.set(encryptedMessageBuffer, fileBuffer.byteLength + headerBuffer.byteLength);

        const encodedBlob = new Blob([combinedBuffer]);
        
        self.postMessage({ encodedBlob }, [combinedBuffer.buffer]);

    } catch (e) {
        self.postMessage({ error: e instanceof Error ? e.message : 'An unknown encryption error occurred.' });
    }
};
