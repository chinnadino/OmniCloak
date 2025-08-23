
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = function(e) {
    const { message, password } = e.data;

    if (!message || !password) {
        self.postMessage({ error: 'Message and password are required.' });
        return;
    }

    try {
        const encrypted = CryptoJS.AES.encrypt(message, password).toString();
        self.postMessage({ payload: encrypted });
    } catch (error) {
        self.postMessage({ error: 'Encryption failed: ' + error.message });
    }
};
