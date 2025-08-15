
// crypto-js is required for this worker
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = (event) => {
    try {
        const { fileBuffer, password } = event.data;

        if (!fileBuffer || !password) {
            throw new Error("File buffer and password are required.");
        }

        // Convert ArrayBuffer to WordArray
        const wordArray = CryptoJS.lib.WordArray.create(fileBuffer);

        // Generate a random salt
        const salt = CryptoJS.lib.WordArray.random(128 / 8);

        // Derive key. 256 bits, 1000 iterations.
        const key = CryptoJS.PBKDF2(password, salt, {
            keySize: 256 / 32,
            iterations: 1000
        });

        // Generate a random IV
        const iv = CryptoJS.lib.WordArray.random(128 / 8);

        // Encrypt
        const encrypted = CryptoJS.AES.encrypt(wordArray, key, {
            iv: iv,
            padding: CryptoJS.pad.Pkcs7,
            mode: CryptoJS.mode.CBC
        });
        
        // Combine salt, iv and ciphertext for storage
        const encryptedData = {
            salt: salt.toString(CryptoJS.enc.Base64),
            iv: iv.toString(CryptoJS.enc.Base64),
            ciphertext: encrypted.ciphertext.toString(CryptoJS.enc.Base64)
        };
        
        const encryptedJson = JSON.stringify(encryptedData);
        const encodedBlob = new Blob([encryptedJson], { type: 'application/json' });

        self.postMessage({ encodedBlob });

    } catch (error) {
        self.postMessage({ error: 'encryption failed: ' + error.message });
    }
};
