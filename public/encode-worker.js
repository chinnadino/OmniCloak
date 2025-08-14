// public/encode-worker.js

// --- 1. Web Crypto API Setup ---
// These functions provide the core encryption capabilities.

// Generates a random salt for the key derivation. Using a salt means the same
// password will produce a different key each time, which is more secure.
function getSalt() {
  return self.crypto.getRandomValues(new Uint8Array(16));
}

// Derives a key from a password using PBKDF2. This is a standard way to
// "stretch" a password to make it more resistant to brute-force attacks.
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

// Encrypts data using AES-GCM. The salt and IV (Initialization Vector) are
// prepended to the ciphertext so they can be used for decryption.
async function encryptData(password, data) {
  const salt = getSalt();
  const iv = self.crypto.getRandomValues(new Uint8Array(12));
  const key = await getKey(password, salt);
  const encrypted = await self.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    key,
    data
  );

  const finalData = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
  finalData.set(salt, 0);
  finalData.set(iv, salt.length);
  finalData.set(new Uint8Array(encrypted), salt.length + iv.length);
  
  return finalData;
}

// --- 2. Main Worker Logic ---

self.onmessage = async (event) => {
  const { fileBuffer, message, password } = event.data;

  if (!fileBuffer) {
    self.postMessage({ error: 'No file buffer provided.' });
    return;
  }
  
  try {
    let finalBlob;
    
    // If there's a message, it's a "cloaking" operation.
    // Otherwise, it's a "pure encryption" operation.
    if (message) {
      // --- Cloaking Logic ---
      const messageBuffer = new TextEncoder().encode(message);
      const dataToAppend = password 
        ? await encryptData(password, messageBuffer) 
        : messageBuffer;
      
      const marker = new TextEncoder().encode('::SECRET_MESSAGE::');
      const lengthData = new ArrayBuffer(8);
      new DataView(lengthData).setBigUint64(0, BigInt(dataToAppend.length));
      
      finalBlob = new Blob([
        fileBuffer,
        marker,
        lengthData,
        dataToAppend,
      ]);

    } else {
      // --- Pure Encryption Logic (for FileCryptor) ---
      if (!password) {
        throw new Error("A password is required for encryption.");
      }
      const encryptedBuffer = await encryptData(password, fileBuffer);
      finalBlob = new Blob([encryptedBuffer]);
    }

    self.postMessage({ encodedBlob: finalBlob });
  } catch (e) {
    self.postMessage({ error: e.message || 'An unknown error occurred during encoding.' });
  }
};
