
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

const START_MARKER = new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF, 0xBA, 0xAD, 0xF0, 0x0D, 0xCA, 0xFE, 0xD0, 0x0D, 0x13, 0x37, 0xBE, 0xEF]);

self.onmessage = function (e) {
  const { fileBuffer, password } = e.data;

  try {
    const dataView = new Uint8Array(fileBuffer);
    let markerIndex = -1;

    // Search for the marker from the end of the file
    for (let i = dataView.length - START_MARKER.length; i >= 0; i--) {
        let found = true;
        for (let j = 0; j < START_MARKER.length; j++) {
            if (dataView[i + j] !== START_MARKER[j]) {
                found = false;
                break;
            }
        }
        if (found) {
            markerIndex = i;
            break;
        }
    }

    if (markerIndex === -1) {
      throw new Error("No secret message found in this file.");
    }

    const encryptedDataArr = dataView.slice(markerIndex + START_MARKER.length);
    const encryptedData = new TextDecoder().decode(encryptedDataArr);
    
    let message;
    if (encryptedData.startsWith('U2FsdGVkX1')) { // Likely encrypted
        if (!password) {
            throw new Error("A password was provided during cloaking, but none was provided for uncloaking.");
        }
        try {
            const bytes = CryptoJS.AES.decrypt(encryptedData, password);
            message = bytes.toString(CryptoJS.enc.Utf8);
            if (!message) {
                 throw new Error("Decryption failed. Please check your password.");
            }
        } catch (err) {
             throw new Error("Decryption failed. Please check your password.");
        }
    } else { // Plaintext
        if (password) {
             throw new Error("A password was provided for uncloaking, but the message was not encrypted.");
        }
        message = encryptedData;
    }

    self.postMessage({ message });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
