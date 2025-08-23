
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = (event) => {
    try {
        const { message } = event.data;
        if (!message) {
            throw new Error("A message is required to generate a link.");
        }

        // Generate a random, strong key for this specific secret
        const key = CryptoJS.lib.WordArray.random(256 / 8).toString(CryptoJS.enc.Hex);

        // Encrypt the message with the generated key
        const payload = CryptoJS.AES.encrypt(message, key).toString();

        self.postMessage({ payload, key });
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
