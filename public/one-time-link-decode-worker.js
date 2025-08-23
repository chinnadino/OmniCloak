
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = (event) => {
    try {
        const { payload, key } = event.data;

        if (!payload || !key) {
            throw new Error("Payload and key are required for decryption.");
        }

        const decryptedBytes = CryptoJS.AES.decrypt(payload, key);
        const message = decryptedBytes.toString(CryptoJS.enc.Utf8);
        
        if (!message) {
            throw new Error("Decryption failed. The data may be corrupted or the key is incorrect.");
        }

        self.postMessage({ message });
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
