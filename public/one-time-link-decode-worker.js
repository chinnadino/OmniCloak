
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

self.onmessage = function (event) {
  try {
    const { payload, key } = event.data;
    
    if (!payload || !key) {
        throw new Error("Invalid payload or key.");
    }
    
    // 1. Decode the payload from base64
    const encryptedBase64 = CryptoJS.enc.Base64.parse(payload).toString(CryptoJS.enc.Utf8);

    // 2. Decrypt using the provided key
    const bytes = CryptoJS.AES.decrypt(encryptedBase64, key);
    const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
    
    if (!decryptedMessage) {
        throw new Error("Decryption failed. The key may be incorrect or the data corrupted.");
    }

    self.postMessage({ message: decryptedMessage });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
