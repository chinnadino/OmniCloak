// public/cryptor-decode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');


/**
 * Converts a WordArray object to a Uint8Array.
 * @param {WordArray} wordArray The WordArray object.
 * @returns {Uint8Array} The converted Uint8Array.
 */
function wordToUint8Array(wordArray) {
    const l = wordArray.sigBytes;
    const words = wordArray.words;
    const result = new Uint8Array(l);
    var i = 0;
    while (i < l) {
        var w = words[i / 4 | 0];
        result[i] = (w >> (24 - (i % 4) * 8)) & 0xff;
        i++;
    }
    return result;
}

/**
 * Converts a Uint8Array to a WordArray object.
 * @param {Uint8Array} u8arr The Uint8Array.
 * @returns {WordArray} The converted WordArray.
 */
function uint8ToWordArray(u8arr) {
    const l = u8arr.length;
    const words = [];
    for (var i = 0; i < l; i++) {
        words[i >>> 2] |= u8arr[i] << (24 - (i % 4) * 8);
    }
    return CryptoJS.lib.WordArray.create(words, l);
}


const MARKER = '::ENCRYPTED_FILE::';

onmessage = function(e) {
    const { fileBuffer, password } = e.data;
    const view = new Uint8Array(fileBuffer);
    const textDecoder = new TextDecoder();
    
    // Find marker
    let markerIndex = -1;
    for (let i = view.length - 100; i >= 0; i--) {
        if (textDecoder.decode(view.slice(i, i + MARKER.length)) === MARKER) {
            markerIndex = i;
            break;
        }
    }
    
    if (markerIndex === -1) {
        postMessage({ error: 'This file does not appear to be encrypted with this tool.' });
        return;
    }

    try {
        const metadataJson = textDecoder.decode(view.slice(markerIndex + MARKER.length));
        const { iv, salt, ciphertext } = JSON.parse(metadataJson);
        
        // Convert from Base64
        const ivWords = CryptoJS.enc.Base64.parse(iv);
        const saltWords = CryptoJS.enc.Base64.parse(salt);
        const ciphertextWords = CryptoJS.enc.Base64.parse(ciphertext);
        
        // Derive the key
        const key = CryptoJS.PBKDF2(password, saltWords, { keySize: 256 / 32, iterations: 1000 });
        
        // Attempt decryption
        const decrypted = CryptoJS.AES.decrypt({ ciphertext: ciphertextWords }, key, {
            iv: ivWords,
            mode: CryptoJS.mode.CBC,
            padding: CryptoJS.pad.Pkcs7
        });
        
        // *** CRITICAL CHECK ***
        // Check if decryption produced valid data before trying to use it.
        // A wrong password results in sigBytes being 0.
        if (decrypted.sigBytes <= 0) {
            postMessage({ error: 'decryption failed' });
            return;
        }

        const decryptedArray = wordToUint8Array(decrypted);

        // Restore original file by concatenating the original part and the decrypted part
        const originalFilePart = new Uint8Array(fileBuffer, 0, markerIndex);
        const restoredFile = new Uint8Array(originalFilePart.length + decryptedArray.length);
        restoredFile.set(originalFilePart);
        restoredFile.set(decryptedArray, originalFilePart.length);
        
        postMessage({
            decryptedBlob: new Blob([restoredFile.buffer])
        });

    } catch (err) {
        console.error("Decryption worker error:", err);
        // This will now primarily catch JSON parsing errors or other unexpected issues.
        postMessage({ error: 'An unexpected error occurred during decryption.' });
    }
};
