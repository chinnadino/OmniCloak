// public/decode-worker.js

/**
 * Decrypts data using AES-GCM.
 * @param {ArrayBuffer} data The data to decrypt.
 * @param {string} password The password to use for decryption.
 * @returns {Promise<ArrayBuffer>} The decrypted data.
 */
async function decrypt(data, password) {
  try {
    const salt = data.slice(0, 16);
    const iv = data.slice(16, 28);
    const encryptedData = data.slice(28);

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
      ["decrypt"]
    );

    const decrypted = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv,
      },
      key,
      encryptedData
    );
    return decrypted;
  } catch (e) {
    console.error("Decryption failed:", e);
    throw new Error("Decryption failed. Check password or file integrity.");
  }
}

/**
 * Main message handler for the worker.
 */
self.onmessage = async (event) => {
  const { imageDataUrl, fileBuffer, password } = event.data;
  const MARKER = "CLOAKED_DATA_";
  const MARKER_BUFFER = new TextEncoder().encode(MARKER);

  try {
    let data;
    if (imageDataUrl) {
      // --- Image Decoding ---
      const response = await fetch(imageDataUrl);
      const blob = await response.blob();
      data = new Uint8Array(await blob.arrayBuffer());

      let binaryString = "";
      for (let i = 0; i < data.length; i++) {
        if (i % 4 < 3) { // Only read from R, G, B channels
          binaryString += (data[i] & 1).toString();
        }
      }

      let jsonString = "";
      for (let i = 0; i < binaryString.length; i += 8) {
        const byte = binaryString.slice(i, i + 8);
        if (byte.length === 8) {
          const charCode = parseInt(byte, 2);
          jsonString += String.fromCharCode(charCode);
        }
      }

      const endIndex = jsonString.indexOf("\0");
      if (endIndex === -1) {
        throw new Error("No hidden message found.");
      }

      const finalJson = jsonString.slice(0, endIndex);
      const parsedData = JSON.parse(finalJson);
      
      let message = parsedData.message;
      if (parsedData.encrypted && password) {
         const decodedData = new Uint8Array(atob(message).split('').map(c => c.charCodeAt(0)));
         const decrypted = await decrypt(decodedData.buffer, password);
         message = new TextDecoder().decode(decrypted);
      } else if (parsedData.encrypted && !password) {
        throw new Error("Password required for this encrypted message.");
      }

      postMessage({ message });

    } else if (fileBuffer) {
      // --- File Decoding ---
      let fileBytes = new Uint8Array(fileBuffer);
      let markerIndex = -1;
      // Find the last occurrence of the marker
      for (let i = fileBytes.length - MARKER_BUFFER.length; i >= 0; i--) {
        let found = true;
        for (let j = 0; j < MARKER_BUFFER.length; j++) {
          if (fileBytes[i + j] !== MARKER_BUFFER[j]) {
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

      const originalFileBytes = fileBytes.slice(0, markerIndex);
      const messageData = fileBytes.slice(markerIndex + MARKER_BUFFER.length);
      const messageDataBuffer = messageData.buffer;
      
      let finalMessageData = messageDataBuffer;
      // Check if message is encrypted (by trying to parse JSON)
      let isEncrypted = false;
      try {
        const text = new TextDecoder().decode(finalMessageData);
        const parsed = JSON.parse(text);
        if (parsed.encrypted) {
            isEncrypted = true;
            const decodedData = new Uint8Array(atob(parsed.payload).split('').map(c => c.charCodeAt(0)));
            finalMessageData = decodedData.buffer;
        }
      } catch (e) {
        // Not JSON, so not encrypted in the new format. Treat as raw data.
      }


      if (isEncrypted) {
        if (!password) {
          throw new Error("A password is required to decrypt the message in this file.");
        }
        const decrypted = await decrypt(finalMessageData, password);
        postMessage({ message: new TextDecoder().decode(decrypted), decryptedBlob: new Blob([originalFileBytes]) });
      } else {
        // Not encrypted, could be old format or just raw data.
        try {
            // Attempt decryption directly (for backward compatibility)
            if (password) {
                 const decrypted = await decrypt(finalMessageData, password);
                 postMessage({ message: new TextDecoder().decode(decrypted), decryptedBlob: new Blob([originalFileBytes]) });
            } else {
                 postMessage({ message: new TextDecoder().decode(finalMessageData), decryptedBlob: new Blob([originalFileBytes]) });
            }
        } catch(e) {
            // If decryption fails, it might be unencrypted text
            postMessage({ message: new TextDecoder().decode(finalMessageData), decryptedBlob: new Blob([originalFileBytes]) });
        }
      }
    } else {
      throw new Error("Worker error: No image data or file buffer was provided.");
    }
  } catch (error) {
    console.error("Decoding worker error:", error);
    postMessage({ error: error.message || "An unknown error occurred during decoding." });
  }
};
