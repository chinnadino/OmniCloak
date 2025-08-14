// public/decode-worker.js
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js");

const MARKER = "::SECRET::";

// --- DECODING LOGIC (for any file type) ---
function decodeFromFile(fileBuffer, password) {
  const view = new Uint8Array(fileBuffer);
  const markerBytes = new TextEncoder().encode(MARKER);
  
  let markerIndex = -1;
  for (let i = view.length - markerBytes.length - 1; i >= 0; i--) {
    let found = true;
    for (let j = 0; j < markerBytes.length; j++) {
      if (view[i + j] !== markerBytes[j]) {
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

  const encryptedData = new TextDecoder().decode(view.slice(markerIndex + markerBytes.length));

  if (!password) {
    // If there's no password, the data should not be encrypted JSON.
    // It should be the raw message. We check if it looks like CryptoJS output.
    if (encryptedData.startsWith('{"ct":"')) {
        throw new Error("This message appears to be encrypted, but no password was provided.");
    }
    return encryptedData;
  }
  
  // If a password is provided, we expect it to be encrypted.
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, password);
    const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
    if (!decryptedMessage) {
        throw new Error(); // Triggers the catch block
    }
    return decryptedMessage;
  } catch (e) {
    throw new Error("Decryption failed. Please check your password and try again.");
  }
}


// --- DECODING LOGIC (for images) ---
function decodeFromImage(imageData, password) {
  const { width, height, data } = imageData;
  let binaryMessage = '';
  const marker = '00111010001110100101001101000101010000110101001001000101010101000011101000111010'; // ::SECRET:: in binary

  for (let i = 0; i < data.length; i++) {
    binaryMessage += (data[i] & 1).toString();
  }

  const markerIndex = binaryMessage.indexOf(marker);
  if (markerIndex === -1) {
    throw new Error('No secret message found.');
  }

  const binaryPayload = binaryMessage.substring(0, markerIndex);
  let payload = '';
  for (let i = 0; i < binaryPayload.length; i += 8) {
    const byte = binaryPayload.substr(i, 8);
    if (byte.length === 8) {
      payload += String.fromCharCode(parseInt(byte, 2));
    }
  }

  if (password) {
    try {
      const bytes = CryptoJS.AES.decrypt(payload, password);
      const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
      if (!decryptedMessage) {
        throw new Error(); // Triggers catch block
      }
      return decryptedMessage;
    } catch (e) {
      throw new Error('Decryption failed. Please check your password.');
    }
  }

  if (payload.startsWith('{"ct":"')) {
    throw new Error("This message appears to be encrypted, but no password was provided.");
  }
  return payload;
}

// --- MAIN WORKER LOGIC ---
self.onmessage = function (event) {
  try {
    const { imageDataUrl, fileBuffer, password } = event.data;

    if (imageDataUrl) {
        // Create an image element to get its data
        const img = new OffscreenCanvas(1, 1).getContext('2d').canvas;
        const imgBitmapPromise = fetch(imageDataUrl)
            .then(res => res.blob())
            .then(blob => createImageBitmap(blob));

        imgBitmapPromise.then(imageBitmap => {
            const canvas = new OffscreenCanvas(imageBitmap.width, imageBitmap.height);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(imageBitmap, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const message = decodeFromImage(imageData, password);
            self.postMessage({ message });
        }).catch(e => {
            self.postMessage({ error: e.message || "Failed to process image." });
        });

    } else if (fileBuffer) {
        const message = decodeFromFile(fileBuffer, password);
        self.postMessage({ message });
    } else {
        self.postMessage({ error: "No image or file buffer provided." });
    }

  } catch (e) {
    self.postMessage({ error: e.message || 'An unknown error occurred during decoding.' });
  }
};
