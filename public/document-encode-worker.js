
// public/document-encode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";

onmessage = (event) => {
    try {
        const { fileBuffer, message, password } = event.data;
        const originalFile = new Uint8Array(fileBuffer);

        let finalMessage;
        const isEncrypted = !!password;

        if (isEncrypted) {
            finalMessage = CryptoJS.AES.encrypt(message, password).toString();
        } else {
            finalMessage = message;
        }

        const messageWithHeader = SECRET_HEADER + JSON.stringify({
            encrypted: finalMessage,
            isEncrypted: isEncrypted,
        });

        const messageBytes = new TextEncoder().encode(messageWithHeader);
        const newFile = new Uint8Array(originalFile.length + messageBytes.length);

        newFile.set(originalFile, 0);
        newFile.set(messageBytes, originalFile.length);

        const encodedBlob = new Blob([newFile], { type: 'application/octet-stream' });
        postMessage({ encodedBlob });

    } catch (error) {
        postMessage({ error: error.message });
    }
};

    