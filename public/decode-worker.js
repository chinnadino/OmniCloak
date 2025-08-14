
// A dedicated worker for decoding messages from images.
// This runs in a separate thread from the main UI, so it doesn't block the UI.

/**
 * Derives a key from a password using PBKDF2.
 * @param {string} password - The user's password.
 * @param {Uint8Array} salt - The salt to use for key derivation.
 * @returns {Promise<CryptoKey>} - The derived cryptographic key.
 */
async function deriveKey(password, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await self.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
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

/**
 * Decrypts a message using AES-GCM.
 * @param {Uint8Array} ciphertext - The encrypted data.
 *param {string} password - The password to use for decryption.
 * @returns {Promise<string>} - The decrypted plaintext message.
 */
async function decrypt(ciphertext, password) {
  try {
    const salt = ciphertext.slice(0, 16);
    const iv = ciphertext.slice(16, 16 + 12);
    const data = ciphertext.slice(16 + 12);
    const key = await deriveKey(password, salt);
    const decrypted = await self.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      key,
      data
    );
    return new TextDecoder().decode(decrypted);
  } catch (e) {
    throw new Error('Decryption failed. Check the password.');
  }
}

self.onmessage = async (event) => {
  try {
    const { imageData, password } = event.data;
    const { data } = imageData; // data is a an array of RGBA values (Uint8ClampedArray)
    const delimiter = '1111111111111110';
    let binaryMessage = '';
    let foundDelimiter = false;

    // Iterate through the pixel data to extract the LSBs
    for (let i = 0; i < data.length; i += 4) {
      // Extract the LSB from the R, G, and B channels
      const r = data[i].toString(2).slice(-1);
      const g = data[i + 1].toString(2).slice(-1);
      const b = data[i + 2].toString(2).slice(-1);
      binaryMessage += r + g + b;

      // Check if the end of the message has been reached
      if (binaryMessage.endsWith(delimiter)) {
        binaryMessage = binaryMessage.slice(0, -delimiter.length);
        foundDelimiter = true;
        break;
      }
    }

    if (!foundDelimiter) {
       postMessage({ error: 'No message found. Delimiter not present.' });
       return;
    }

    // Convert the binary string to a Uint8Array
    const byteLength = Math.ceil(binaryMessage.length / 8);
    const bytes = new Uint8Array(byteLength);
    for (let i = 0; i < byteLength; i++) {
      const byte = binaryMessage.substring(i * 8, (i + 1) * 8);
      bytes[i] = parseInt(byte, 2);
    }
    
    let message = '';
    // If a password is provided, decrypt the message. Otherwise, decode it as plaintext.
    if (password) {
      message = await decrypt(bytes, password);
    } else {
      message = new TextDecoder().decode(bytes);
    }

    // Send the decoded message back to the main thread.
    postMessage({ message });
  } catch (e) {
    // If an error occurs, send an error message back to the main thread.
    postMessage({ error: e.message || 'An unknown error occurred during decoding.' });
  }
};
