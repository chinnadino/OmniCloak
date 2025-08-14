// This is a standalone worker script for decoding messages from images.
// It must not import any other modules.

const EOM = '1111111111111110'; // End of Message delimiter

// A simplified crypto implementation for the worker environment
const crypto = self.crypto;

/**
 * Derives a key from a password and salt using PBKDF2.
 * @param {string} password - The user's password.
 * @param {Uint8Array} salt - The salt for key derivation.
 * @returns {Promise<CryptoKey>} The derived cryptographic key.
 */
async function deriveKey(password, salt) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Decrypts data using AES-GCM.
 * @param {Uint8Array} data - The data to decrypt.
 * @param {string} password - The password to use for decryption.
 * @param {Uint8Array} salt - The salt used for key derivation.
 * @param {Uint8Array} iv - The initialization vector.
 * @returns {Promise<string>} The decrypted plaintext message.
 */
async function decrypt(data, password, salt, iv) {
  try {
    const key = await deriveKey(password, salt);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      data
    );
    return new TextDecoder().decode(decrypted);
  } catch (e) {
    console.error('Decryption failed:', e);
    // Propagate a specific error message to the main thread
    throw new Error('Decryption failed. Check password or data integrity.');
  }
}

/**
 * Converts a string of binary digits to a Uint8Array.
 * @param {string} bin - The binary string.
 * @returns {Uint8Array} The resulting byte array.
 */
function binaryToBytes(bin) {
  const bytes = new Uint8Array(bin.length / 8);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(bin.substr(i * 8, 8), 2);
  }
  return bytes;
}

self.onmessage = async (event) => {
  const { imageData, password } = event.data;
  const { data } = imageData; // data is a Uint8ClampedArray

  try {
    let binaryMessage = '';
    for (let i = 0; i < data.length; i += 4) {
      // Extract the LSB from the R, G, and B channels
      binaryMessage += (data[i] & 1).toString();
      binaryMessage += (data[i + 1] & 1).toString();
      binaryMessage += (data[i + 2] & 1).toString();
    }

    const eomIndex = binaryMessage.indexOf(EOM);
    if (eomIndex === -1) {
      self.postMessage({ message: null });
      return;
    }

    const relevantBits = binaryMessage.substring(0, eomIndex);
    const messageBytes = binaryToBytes(relevantBits);

    // The first byte is the encryption flag
    const isEncrypted = messageBytes[0] === 1;
    let finalMessage = '';

    if (isEncrypted) {
      if (!password) {
        throw new Error('A password is required to decrypt this message.');
      }
      
      // Extract salt, iv, and the actual ciphertext
      const salt = messageBytes.slice(1, 17); // 16 bytes for salt
      const iv = messageBytes.slice(17, 29); // 12 bytes for iv
      const ciphertext = messageBytes.slice(29);

      if (salt.length !== 16 || iv.length !== 12 || ciphertext.length === 0) {
        throw new Error('Invalid encrypted message format.');
      }
      
      finalMessage = await decrypt(ciphertext, password, salt, iv);

    } else {
       // It's a plaintext message, skip the first byte (flag)
      const plaintextBytes = messageBytes.slice(1);
      finalMessage = new TextDecoder().decode(plaintextBytes);
    }
    
    self.postMessage({ message: finalMessage });

  } catch (e) {
    self.postMessage({ error: e.message || 'An unknown error occurred during decoding.' });
  }
};
