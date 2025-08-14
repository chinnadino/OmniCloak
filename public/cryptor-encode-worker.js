// public/cryptor-encode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');


self.onmessage = function (e) {
  const { fileBuffer, password } = e.data;

  try {
    const dataArray = new Uint8Array(fileBuffer);
    
    // We will encrypt the entire file content
    const wordArray = CryptoJS.lib.WordArray.create(dataArray);
    const encrypted = CryptoJS.AES.encrypt(wordArray, password).toString();

    // The original file is not included, only the encrypted data.
    // For simplicity, we just save the encrypted string.
    // We add a simple "header" to indicate the file is encrypted.
    const delimiter = '::ENCRYPTED::';
    const finalContent = delimiter + encrypted;

    const encodedBlob = new Blob([finalContent], { type: 'application/octet-stream' });
    self.postMessage({ encodedBlob });

  } catch(error) {
    self.postMessage({ error: error.message || "encryption failed" });
  }
};
