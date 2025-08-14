
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

// Use a highly unique byte sequence as a marker.
const START_MARKER = new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF, 0xBA, 0xAD, 0xF0, 0x0D, 0xCA, 0xFE, 0xD0, 0x0D, 0x13, 0x37, 0xBE, 0xEF]);


self.onmessage = function (e) {
  const { fileBuffer, message, password } = e.data;

  try {
    const originalFile = new Uint8Array(fileBuffer);
    let messageToAppend = message;

    if (password) {
      messageToAppend = CryptoJS.AES.encrypt(message, password).toString();
    }
    
    const messageBytes = new TextEncoder().encode(messageToAppend);
    
    const combined = new Uint8Array(originalFile.length + START_MARKER.length + messageBytes.length);
    combined.set(originalFile, 0);
    combined.set(START_MARKER, originalFile.length);
    combined.set(messageBytes, originalFile.length + START_MARKER.length);

    const encodedBlob = new Blob([combined], { type: 'application/octet-stream' });
    self.postMessage({ encodedBlob }, [combined.buffer]);

  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
