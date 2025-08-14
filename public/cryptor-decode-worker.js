
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = function (e) {
  const { fileBuffer, password } = e.data;

  try {
    const dataView = new DataView(fileBuffer);
    const decoder = new TextDecoder();

    // Read the metadata size
    const metadataSize = dataView.getUint32(fileBuffer.byteLength - 4, false);

    // Read the metadata
    const metadataStart = fileBuffer.byteLength - 4 - metadataSize;
    const metadataBuffer = fileBuffer.slice(metadataStart, fileBuffer.byteLength - 4);
    const metadataJson = decoder.decode(metadataBuffer);
    const metadata = JSON.parse(metadataJson);

    if (metadata.tool !== 'FileCryptor') {
      throw new Error('This file does not appear to be encrypted with this tool.');
    }
    
    // Extract encrypted data
    const encryptedData = fileBuffer.slice(0, metadataStart);
    const encryptedString = decoder.decode(encryptedData);

    // Decrypt the data
    const decrypted = CryptoJS.AES.decrypt(encryptedString, password);
    
    // --- THIS IS THE CRITICAL FIX ---
    // Check for decryption failure IMMEDIATELY after the decrypt call.
    if (!decrypted || !decrypted.sigBytes || decrypted.sigBytes <= 0) {
      throw new Error('decryption failed');
    }

    const decryptedBase64 = decrypted.toString(CryptoJS.enc.Utf8);
    const decryptedWords = CryptoJS.enc.Base64.parse(decryptedBase64);

    // Convert WordArray to Uint8Array
    const latin1String = CryptoJS.enc.Latin1.stringify(decryptedWords);
    const uint8Array = new Uint8Array(latin1String.length);
    for (let i = 0; i < latin1String.length; i++) {
        uint8Array[i] = latin1String.charCodeAt(i);
    }

    const decryptedBlob = new Blob([uint8Array], { type: metadata.type });

    self.postMessage({ decryptedBlob }, [uint8Array.buffer]);
  } catch (error) {
    self.postMessage({ error: error.message || 'An unknown decryption error occurred.' });
  }
};
