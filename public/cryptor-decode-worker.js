
// crypto-js is required for this worker
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = async (event) => {
    try {
        const { fileBuffer, password } = event.data;

        if (!fileBuffer || !password) {
            throw new Error("File buffer and password are required.");
        }
        
        // The file is a JSON string, so we read it as text.
        const encryptedJson = await (new Blob([fileBuffer])).text();
        let encryptedData;
        try {
            encryptedData = JSON.parse(encryptedJson);
        } catch(e) {
            throw new Error("not encrypted: File is not a valid encrypted JSON structure.");
        }

        if (!encryptedData.salt || !encryptedData.iv || !encryptedData.ciphertext) {
            throw new Error("not encrypted: The file is missing required encryption data (salt, iv, or ciphertext).");
        }
        
        const salt = CryptoJS.enc.Base64.parse(encryptedData.salt);
        const iv = CryptoJS.enc.Base64.parse(encryptedData.iv);
        
        // Derive key
        const key = CryptoJS.PBKDF2(password, salt, {
            keySize: 256 / 32,
            iterations: 1000
        });

        // Decrypt
        const decrypted = CryptoJS.AES.decrypt({ 
            ciphertext: CryptoJS.enc.Base64.parse(encryptedData.ciphertext)
        }, key, {
            iv: iv,
            padding: CryptoJS.pad.Pkcs7,
            mode: CryptoJS.mode.CBC
        });

        // Critical Check: If decryption fails, the resulting WordArray has zero sigBytes.
        if (decrypted.sigBytes <= 0) {
            throw new Error("decryption failed");
        }

        // Convert the decrypted WordArray to a Uint8Array
        const typedArray = new Uint8Array(decrypted.words.length * 4);
        for (let i = 0; i < decrypted.sigBytes; i++) {
            typedArray[i] = (decrypted.words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
        }
        
        // We only want the meaningful part of the buffer
        const finalBuffer = typedArray.slice(0, decrypted.sigBytes);

        const decryptedBlob = new Blob([finalBuffer]);

        self.postMessage({ decryptedBlob });

    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
