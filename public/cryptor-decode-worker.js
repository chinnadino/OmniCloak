
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

/**
 * Converts a WordArray to a Uint8Array.
 * @param {CryptoJS.lib.WordArray} wordArray The WordArray to convert.
 * @returns {Uint8Array} The converted Uint8Array.
 */
function wordToByteArray(wordArray) {
    const l = wordArray.sigBytes;
    const words = wordArray.words;
    const result = new Uint8Array(l);
    var i = 0;
    while (i < l) {
        result[i] = (words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
        i++;
    }
    return result;
}

/**
 * Converts a Uint8Array to a WordArray.
 * @param {Uint8Array} u8arr The Uint8Array to convert.
 * @returns {CryptoJS.lib.WordArray} The converted WordArray.
 */
function byteToWordArray(u8arr) {
    const l = u8arr.length;
    const words = [];
    for (let i = 0; i < l; i++) {
        words[i >>> 2] |= (u8arr[i] & 0xff) << (24 - (i % 4) * 8);
    }
    return CryptoJS.lib.WordArray.create(words, l);
}


/**
 * Decrypts a file buffer with a password.
 * @param {ArrayBuffer} fileBuffer The file data to decrypt.
 * @param {string} password The password.
 * @returns {Blob} The decrypted file as a Blob.
 */
function decryptFile(fileBuffer, password) {
    try {
        const u8arr = new Uint8Array(fileBuffer);
        const fileContents = byteToWordArray(u8arr);

        // We need to convert the file contents to a string as CryptoJS expects that
        const encryptedJsonStr = CryptoJS.enc.Latin1.stringify(fileContents);

        // Decrypt
        const decrypted = CryptoJS.AES.decrypt(encryptedJsonStr, password);

        if (!decrypted || decrypted.sigBytes <= 0) {
             throw new Error("Decryption resulted in empty content. Check password.");
        }
       
        const decryptedBytes = wordToByteArray(decrypted);

        // We can't know the original mime type, so we use a generic one.
        // The user can rename the file with the correct extension.
        return new Blob([decryptedBytes], { type: 'application/octet-stream' });
    } catch (e) {
        console.error("Decryption error:", e);
        // Throw a specific error for the UI to catch
        throw new Error("Decryption failed. Please check your password and ensure the file is a valid encrypted file.");
    }
}


self.onmessage = async (event) => {
    const { fileBuffer, password } = event.data;

    if (!fileBuffer || !password) {
        self.postMessage({ error: 'Missing file buffer or password for decryption.' });
        return;
    }

    try {
        const decryptedBlob = decryptFile(fileBuffer, password);
        self.postMessage({ decryptedBlob }, [decryptedBlob.arrayBuffer()]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
