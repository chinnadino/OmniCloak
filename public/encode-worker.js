// public/encode-worker.js

/**
 * Encrypts data using AES-GCM.
 * @param {ArrayBuffer} data The data to encrypt.
 * @param {string} password The password to use for encryption.
 * @returns {Promise<ArrayBuffer>} The encrypted data (salt + iv + ciphertext).
 */
async function encrypt(data, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  const key = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt"]
  );

  const encryptedData = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    key,
    data
  );

  const result = new Uint8Array(salt.length + iv.length + encryptedData.byteLength);
  result.set(salt, 0);
  result.set(iv, salt.length);
  result.set(new Uint8Array(encryptedData), salt.length + iv.length);

  return result.buffer;
}

/**
 * Main message handler for the worker.
 */
self.onmessage = async (event) => {
  const { imageDataUrl, fileBuffer, message, password } = event.data;

  // This marker helps us find the hidden data later.
  const MARKER = "CLOAKED_DATA_";

  try {
    // --- IMAGE ENCODING ---
    if (imageDataUrl) {
      const response = await fetch(imageDataUrl);
      const originalBlob = await response.blob();
      
      const imageBitmap = await createImageBitmap(originalBlob);
      const canvas = new OffscreenCanvas(imageBitmap.width, imageBitmap.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(imageBitmap, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      let dataToHide;
      if (password) {
        const messageBuffer = new TextEncoder().encode(message);
        const encryptedBuffer = await encrypt(messageBuffer, password);
        const encryptedBase64 = btoa(String.fromCharCode.apply(null, new Uint8Array(encryptedBuffer)));
        dataToHide = JSON.stringify({ message: encryptedBase64, encrypted: true });
      } else {
        dataToHide = JSON.stringify({ message: message, encrypted: false });
      }
      
      dataToHide += "\0"; // Null terminator

      let binaryString = "";
      for (let i = 0; i < dataToHide.length; i++) {
        binaryString += dataToHide[i].charCodeAt(0).toString(2).padStart(8, '0');
      }

      if (binaryString.length > data.length * 3 / 4) {
          throw new Error("Message is too long to hide in this image.");
      }

      let bitIndex = 0;
      for (let i = 0; i < data.length && bitIndex < binaryString.length; i++) {
        // Alpha channel (i % 4 === 3) is skipped
        if (i % 4 < 3) {
          data[i] = (data[i] & 0xFE) | parseInt(binaryString[bitIndex], 2);
          bitIndex++;
        }
      }
      
      ctx.putImageData(imageData, 0, 0);

      const encodedBlob = await canvas.convertToBlob({ type: 'image/png' });
      postMessage({ encodedBlob });

    } 
    // --- FILE ENCODING / CRYPTING ---
    else if (fileBuffer) {
      let finalMessageBytes;
      
      // Pure encryption mode (FileCryptor)
      if (message === null) {
          if (!password) {
              throw new Error("Password is required for file encryption.");
          }
          const encryptedBuffer = await encrypt(fileBuffer, password);
          finalMessageBytes = new Uint8Array(encryptedBuffer);
      
      // Appending message mode (FileCloak / Multimodal)
      } else {
        const messageBytes = new TextEncoder().encode(message);
        const markerBytes = new TextEncoder().encode(MARKER);
        
        let dataToAppend;
        if (password) {
          const encryptedBuffer = await encrypt(messageBytes.buffer, password);
          const payload = {
            encrypted: true,
            payload: btoa(String.fromCharCode.apply(null, new Uint8Array(encryptedBuffer)))
          };
          dataToAppend = new TextEncoder().encode(JSON.stringify(payload));
        } else {
          dataToAppend = messageBytes;
        }

        finalMessageBytes = new Uint8Array(
          fileBuffer.byteLength + markerBytes.length + dataToAppend.length
        );
        finalMessageBytes.set(new Uint8Array(fileBuffer), 0);
        finalMessageBytes.set(markerBytes, fileBuffer.byteLength);
        finalMessageBytes.set(dataToAppend, fileBuffer.byteLength + markerBytes.length);
      }

      const encodedBlob = new Blob([finalMessageBytes], { type: 'application/octet-stream' });
      postMessage({ encodedBlob });
    } 
    // --- ERROR ---
    else {
      throw new Error("Worker error: No image data or file buffer was provided.");
    }
  } catch (error) {
    console.error("Encoding worker error:", error);
    postMessage({ error: error.message || "An unknown error occurred during encoding." });
  }
};
