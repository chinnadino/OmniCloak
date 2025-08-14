
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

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
 * Encrypts a file buffer with a password.
 * @param {ArrayBuffer} fileBuffer The file data to encrypt.
 * @param {string} password The password.
 * @returns {Blob} The encrypted file as a Blob.
 */
function encryptFile(fileBuffer, password) {
    const u8arr = new Uint8Array(fileBuffer);
    const wordArray = byteToWordArray(u8arr);
    const encrypted = CryptoJS.AES.encrypt(wordArray, password);
    
    // The result of encryption is an object. To store it as a file,
    // we convert it to a JSON string, which can then be written to a blob.
    const encryptedJsonStr = encrypted.toString();
    const encryptedBytes = CryptoJS.enc.Latin1.parse(encryptedJsonStr);
    const finalBytes = wordToByteArray(encryptedBytes);
    
    return new Blob([finalBytes], { type: 'application/octet-stream' });
}


self.onmessage = async (event) => {
    const { fileBuffer, password } = event.data;

    if (!fileBuffer || !password) {
        self.postMessage({ error: 'Missing file buffer or password for encryption.' });
        return;
    }

    try {
        const encodedBlob = encryptFile(fileBuffer, password);
        self.postMessage({ encodedBlob }, [encodedBlob.arrayBuffer()]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
