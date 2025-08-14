// public/audio-decode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = function (e) {
  const { fileBuffer, password } = e.data;

  // This is a highly unique, 16-byte hexadecimal sequence.
  const DELIMITER = new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF, 0xBA, 0xAD, 0xF0, 0x0D, 0xCA, 0xFE, 0xD0, 0x0D, 0x13, 0x37, 0xBE, 0xEF]);
  const fileBytes = new Uint8Array(fileBuffer);
  let message = '';
  let delimiterIndex = -1;

  // Search for the delimiter from the end of the file.
  for (let i = fileBytes.length - DELIMITER.length; i >= 0; i--) {
    let found = true;
    for (let j = 0; j < DELIMITER.length; j++) {
      if (fileBytes[i + j] !== DELIMITER[j]) {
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
    self.postMessage({ error: 'No secret message found' });
    return;
  }

  try {
    const messageBytes = fileBytes.slice(delimiterIndex + DELIMITER.length);
    const encryptedMessage = new TextDecoder().decode(messageBytes);

    const isEncrypted = encryptedMessage.startsWith('U2FsdGVkX1');
    
    if (isEncrypted) {
      if (!password) {
        self.postMessage({ error: 'password is required' });
        return;
      }
      
      const decrypted = CryptoJS.AES.decrypt(encryptedMessage, password);
      
      // This is the critical check. A failed decryption results in a WordArray with no significant bytes.
      if (!decrypted || !decrypted.sigBytes || decrypted.sigBytes <= 0) {
        // This explicitly identifies a wrong password.
        self.postMessage({ error: 'decryption failed' });
        return;
      }
      
      message = decrypted.toString(CryptoJS.enc.Utf8);
      
      // It's also possible the decrypted content is an empty string, which is another sign of a wrong password.
      if (!message) {
         self.postMessage({ error: 'decryption failed' });
         return;
      }

    } else {
      // If the message is not encrypted, but a password was provided, it's an error.
      if (password) {
          self.postMessage({ error: 'decryption failed' }); // Or a more specific error
          return;
      }
      message = encryptedMessage;
    }

    self.postMessage({ message });
  } catch (err) {
     // This will catch any other unexpected errors during the process.
     self.postMessage({ error: 'decryption failed' });
  }
};
