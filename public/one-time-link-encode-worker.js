
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

self.onmessage = function (event) {
  try {
    const { message } = event.data;

    // 1. Generate a random, cryptographically-strong key
    const key = CryptoJS.lib.WordArray.random(32).toString(CryptoJS.enc.Hex);

    // 2. Encrypt the message with the key using AES
    const encrypted = CryptoJS.AES.encrypt(message, key).toString();

    // 3. The payload is the base64-encoded encrypted message.
    const payload = CryptoJS.enc.Utf8.parse(encrypted).toString(CryptoJS.enc.Base64);
    
    // 4. Return the payload and the key. The key must be kept secret and is part of the URL.
    self.postMessage({ payload, key });

  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
