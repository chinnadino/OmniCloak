// public/decode-worker.js

// --- 1. Web Crypto API Setup ---
// These functions provide the core encryption and decryption capabilities.

// Derives a key from a password using PBKDF2. This makes it much harder
// to brute-force the password.
async function getKey(password, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await self.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );
  return self.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

// Decrypts ciphertext using AES-GCM. The IV (Initialization Vector) is
// crucial for security and is extracted from the beginning of the data.
async function decryptData(password, data) {
  const salt = data.slice(0, 16);
  const iv = data.slice(16, 28);
  const encrypted = data.slice(28);
  try {
    const key = await getKey(password, salt);
    const decrypted = await self.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      key,
      encrypted
    );
    return decrypted;
  } catch (e) {
    throw new Error("Decryption failed. Check password or file integrity.");
  }
}

// --- 2. Main Worker Logic ---

self.onmessage = async (event) => {
  const { fileBuffer, password } = event.data;

  if (!fileBuffer) {
    self.postMessage({ error: 'No file buffer provided.' });
    return;
  }

  const dataView = new Uint8Array(fileBuffer);
  const marker = new TextEncoder().encode('::SECRET_MESSAGE::');
  
  try {
    // Find the marker in the file
    let markerIndex = -1;
    for (let i = dataView.length - marker.length - 8; i >= 0; i--) {
      let found = true;
      for (let j = 0; j < marker.length; j++) {
        if (dataView[i + j] !== marker[j]) {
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
       // --- Pure Decryption Logic ---
       // If no marker is found, assume the entire file is the payload.
       // This is for the FileCryptor tool.
       if (!password) {
         // If it's not a cloaked file, it must be an encrypted file requiring a password.
         throw new Error("This file is not cloaked and requires a password to decrypt.");
       }
       const decryptedFileBuffer = await decryptData(password, dataView);
       const decryptedBlob = new Blob([decryptedFileBuffer]);
       self.postMessage({ decryptedBlob }, [decryptedFileBuffer]);

    } else {
      // --- Uncloaking Logic ---
      // If a marker is found, extract the cloaked message.
      const lengthData = new DataView(fileBuffer, markerIndex + marker.length, 8);
      const messageLength = Number(lengthData.getBigUint64(0));
      const messageData = dataView.slice(markerIndex + marker.length + 8, markerIndex + marker.length + 8 + messageLength);

      let messageContent;
      if (password) {
        // Decrypt if password is provided
        const decrypted = await decryptData(password, messageData);
        messageContent = new TextDecoder().decode(decrypted);
      } else {
        // Otherwise, it's plaintext
        messageContent = new TextDecoder().decode(messageData);
      }
      self.postMessage({ message: messageContent });
    }

  } catch (e) {
    self.postMessage({ error: e.message || 'An unknown error occurred during decoding.' });
  }
};
