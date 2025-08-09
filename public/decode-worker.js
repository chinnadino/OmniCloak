
// A simple text decoder to be used in a web worker.
// The message is terminated by a sequence of 8 consecutive zero bits.
const MESSAGE_TERMINATOR = '00000000';

/**
 * Derives a key from a password using PBKDF2.
 * @param {string} password - The password to derive the key from.
 * @param {Uint8Array} salt - The salt to use for key derivation.
 * @returns {Promise<CryptoKey>} The derived key.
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
 * Decrypts data using AES-GCM.
 * @param {Uint8Array} encryptedData - The data to decrypt.
 * @param {string} password - The password to use for decryption.
 * @param {Uint8Array} salt - The salt used for key derivation.
 * @param {Uint8Array} iv - The initialization vector.
 * @returns {Promise<string>} The decrypted message.
 */
async function decrypt(encryptedData, password, salt, iv) {
  try {
    const key = await deriveKey(password, salt);
    const decrypted = await self.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      key,
      encryptedData
    );
    return new TextDecoder().decode(decrypted);
  } catch (e) {
    throw new Error('Decryption failed. Check password.');
  }
}


onmessage = async (event) => {
  try {
    const { imageData, password } = event.data;
    const { data } = imageData;
    let binaryString = '';

    for (let i = 0; i < data.length; i += 4) {
      // Extract the last bit from each color channel (RGB)
      const r = data[i].toString(2).padStart(8, '0');
      const g = data[i + 1].toString(2).padStart(8, '0');
      const b = data[i + 2].toString(2).padStart(8, '0');
      binaryString += r.slice(-1) + g.slice(-1) + b.slice(-1);
    }
    
    // Find the terminator sequence
    const terminatorIndex = binaryString.indexOf(MESSAGE_TERMINATOR);
    if (terminatorIndex === -1) {
      postMessage({ message: '' }); // No message found
      return;
    }

    const messageBinary = binaryString.substring(0, terminatorIndex);
    let messageChars = [];
    for (let i = 0; i < messageBinary.length; i += 8) {
      const byte = messageBinary.substring(i, i + 8);
      if (byte.length === 8) {
        messageChars.push(String.fromCharCode(parseInt(byte, 2)));
      }
    }
    let message = messageChars.join('');

    // Handle encrypted messages
    if (message.startsWith('ENC::')) {
      if (!password) {
        throw new Error('This message is encrypted. A password is required.');
      }
      
      const parts = message.split('::');
      const saltHex = parts[1];
      const ivHex = parts[2];
      const encryptedHex = parts[3];

      const salt = new Uint8Array(saltHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
      const iv = new Uint8Array(ivHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
      const encryptedData = new Uint8Array(encryptedHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));

      const decryptedMessage = await decrypt(encryptedData, password, salt, iv);
      postMessage({ message: decryptedMessage });
    } else {
      postMessage({ message });
    }

  } catch (error) {
    postMessage({ error: error.message || 'An unknown error occurred during decoding.' });
  }
};
