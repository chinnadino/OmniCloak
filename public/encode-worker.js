// This is a standalone worker script for encoding messages into images.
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
 * Encrypts data using AES-GCM.
 * @param {string} data - The plaintext data to encrypt.
 * @param {string} password - The password to use for encryption.
 * @returns {Promise<{ciphertext: Uint8Array, salt: Uint8Array, iv: Uint8Array}>} The encrypted data and its metadata.
 */
async function encrypt(data, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const enc = new TextEncoder();

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    enc.encode(data)
  );

  return { ciphertext: new Uint8Array(ciphertext), salt, iv };
}

/**
 * Converts a Uint8Array to a string of binary digits.
 * @param {Uint8Array} bytes - The byte array to convert.
 * @returns {string} The resulting binary string.
 */
function bytesToBinary(bytes) {
  return bytes.reduce((acc, byte) => acc + byte.toString(2).padStart(8, '0'), '');
}

self.onmessage = async (event) => {
  const { imageData, message, password } = event.data;
  const { data } = imageData; // data is a Uint8ClampedArray

  try {
    let messageBytes;
    const isEncrypted = password && password.length > 0;
    
    // Prepend a flag: 1 for encrypted, 0 for plaintext
    const encryptionFlag = new Uint8Array([isEncrypted ? 1 : 0]);

    if (isEncrypted) {
      const { ciphertext, salt, iv } = await encrypt(message, password);
      // Combine flag, salt, iv, and ciphertext
      messageBytes = new Uint8Array(encryptionFlag.length + salt.length + iv.length + ciphertext.length);
      messageBytes.set(encryptionFlag, 0);
      messageBytes.set(salt, 1);
      messageBytes.set(iv, 1 + salt.length);
      messageBytes.set(ciphertext, 1 + salt.length + iv.length);

    } else {
      const plaintextBytes = new TextEncoder().encode(message);
      // Combine flag and plaintext
      messageBytes = new Uint8Array(encryptionFlag.length + plaintextBytes.length);
      messageBytes.set(encryptionFlag, 0);
      messageBytes.set(plaintextBytes, 1);
    }
    
    const binaryMessage = bytesToBinary(messageBytes) + EOM;
    
    if (binaryMessage.length > data.length / 4 * 3) {
      throw new Error('Message is too long for this image.');
    }

    let bitIndex = 0;
    for (let i = 0; i < data.length && bitIndex < binaryMessage.length; i += 4) {
      // Embed into the LSB of R, G, and B channels
      data[i] = (data[i] & 0xFE) | parseInt(binaryMessage[bitIndex++], 2);
      if (bitIndex >= binaryMessage.length) break;
      data[i + 1] = (data[i + 1] & 0xFE) | parseInt(binaryMessage[bitIndex++], 2);
      if (bitIndex >= binaryMessage.length) break;
      data[i + 2] = (data[i + 2] & 0xFE) | parseInt(binaryMessage[bitIndex++], 2);
    }

    self.postMessage({ imageData }, [imageData.data.buffer]);
  } catch (e) {
    self.postMessage({ error: e.message || 'An unknown error occurred during encoding.' });
  }
};
