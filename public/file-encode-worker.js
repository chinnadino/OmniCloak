importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";

self.onmessage = async (event) => {
    const { fileBuffer, message, password } = event.data;

    try {
        if (!fileBuffer || !message) {
            throw new Error("Missing file data or message for encoding.");
        }

        const finalMessage = password ? CryptoJS.AES.encrypt(message, password).toString() : message;

        const headerBuffer = new TextEncoder().encode(SECRET_HEADER);
        const messageBuffer = new TextEncoder().encode(finalMessage);

        const combinedBuffer = new Uint8Array(fileBuffer.byteLength + headerBuffer.byteLength + messageBuffer.byteLength);
        combinedBuffer.set(new Uint8Array(fileBuffer), 0);
        combinedBuffer.set(headerBuffer, fileBuffer.byteLength);
        combinedBuffer.set(messageBuffer, fileBuffer.byteLength + headerBuffer.byteLength);

        const encodedBlob = new Blob([combinedBuffer]);

        self.postMessage({ encodedBlob }, [combinedBuffer.buffer]);
    } catch (e) {
        self.postMessage({ error: e instanceof Error ? e.message : 'An unknown encoding error occurred.' });
    }
};
