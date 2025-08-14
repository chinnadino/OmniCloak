// public/cryptor-decode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = function (e) {
  const { fileBuffer, password } = e.data;

  try {
    const dataArray = new Uint8Array(fileBuffer);
    
    // Find the delimiter
    const delimiter = new TextEncoder().encode('::ENCRYPTED::');
    let delimiterIndex = -1;
    for (let i = 0; i <= dataArray.length - delimiter.length; i++) {
        let found = true;
        for (let j = 0; j < delimiter.length; j++) {
            if (dataArray[i + j] !== delimiter[j]) {
                found = false;
                break;
            }
        }
        if (found) {
            delimiterIndex = i;
            break;
        }
    }

    if (delimiterIndex === -1) {
        throw new Error("File is not encrypted with this tool.");
    }
    
    const originalFilePart = dataArray.slice(0, delimiterIndex);
    const encryptedDataPart = dataArray.slice(delimiterIndex + delimiter.length);
    const encryptedDataString = new TextDecoder().decode(encryptedDataPart);
    
    const decrypted = CryptoJS.AES.decrypt(encryptedDataString, password);
    
    // CRITICAL FIX: Check if decryption produced a valid result.
    // An incorrect password results in a WordArray with no significant bytes.
    if (!decrypted || !decrypted.sigBytes || decrypted.sigBytes <= 0) {
      throw new Error("decryption failed");
    }

    const decryptedHex = decrypted.toString(CryptoJS.enc.Utf8);
    
    if (!decryptedHex) {
        throw new Error("decryption failed");
    }

    const decryptedArray = new Uint8Array(decryptedHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
    
    const finalFileArray = new Uint8Array(originalFilePart.length + decryptedArray.length);
    finalFileArray.set(originalFilePart, 0);
    finalFileArray.set(decryptedArray, originalFilePart.length);

    const decryptedBlob = new Blob([finalFileArray.buffer]);
    self.postMessage({ decryptedBlob });
    
  } catch (error) {
    self.postMessage({ error: error.message || "decryption failed" });
  }
};
