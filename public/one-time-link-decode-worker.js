
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = function(e) {
    const { payload, password } = e.data;

    if (!payload || !password) {
        self.postMessage({ error: 'Payload and password are required.' });
        return;
    }

    try {
        const bytes = CryptoJS.AES.decrypt(payload, password);
        const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
        
        if (!decryptedMessage) {
            throw new Error("Decryption resulted in an empty message. Check password.");
        }

        self.postMessage({ message: decryptedMessage });
    } catch (error) {
        self.postMessage({ error: 'Decryption failed: ' + error.message });
    }
};
