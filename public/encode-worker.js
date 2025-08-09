
// A simple text encoder to be used in a web worker.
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
 * Encrypts a message using AES-GCM.
 * @param {string} message - The message to encrypt.
 * @param {string} password - The password to use for encryption.
 * @returns {Promise<{encryptedData: ArrayBuffer, salt: Uint8Array, iv: Uint8Array}>}
 *   An object containing the encrypted data, salt, and IV.
 */
async function encrypt(message, password) {
  const salt = self.crypto.getRandomValues(new Uint8Array(16));
  const iv = self.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const enc = new TextEncoder();
  
  const encryptedData = await self.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    key,
    enc.encode(message)
  );

  return { encryptedData, salt, iv };
}

/**
 * Converts a Uint8Array to a hex string.
 * @param {Uint8Array} buffer - The buffer to convert.
 * @returns {string} The hex representation of the buffer.
 */
function toHex(buffer) {
  return Array.from(buffer).map(b => b.toString(16).padStart(2, '0')).join('');
}


onmessage = async (event) => {
    try {
        let { imageData, message, password } = event.data;

        if (password) {
            const { encryptedData, salt, iv } = await encrypt(message, password);
            const encryptedMessage = `ENC::${toHex(salt)}::${toHex(iv)}::${toHex(new Uint8Array(encryptedData))}`;
            message = encryptedMessage;
        }

        const messageBinary = message
            .split('')
            .map(char => char.charCodeAt(0).toString(2).padStart(8, '0'))
            .join('') + MESSAGE_TERMINATOR;
            
        const { data } = imageData;
        const dataLength = data.length;
        const messageLength = messageBinary.length;

        // Check if message is too long for the image
        if (messageLength > (dataLength / 4 * 3)) {
            throw new Error('Message is too long to be encoded in this image.');
        }
        
        let messageIndex = 0;
        for (let i = 0; i < dataLength && messageIndex < messageLength; i += 4) {
            // Embed 3 bits of the message into the R, G, B channels
            for (let j = 0; j < 3; j++) {
                if (messageIndex < messageLength) {
                    const bit = messageBinary[messageIndex];
                    let colorChannel = data[i + j];
                    
                    // Modify the last bit of the color channel
                    if (bit === '1') {
                        colorChannel |= 1; // Set last bit to 1
                    } else {
                        colorChannel &= ~1; // Set last bit to 0
                    }
                    data[i + j] = colorChannel;
                    messageIndex++;
                }
            }
        }
        
        postMessage({ imageData }, [imageData.data.buffer]);
    } catch (error) {
        postMessage({ error: error.message || 'An unknown error occurred during encoding.' });
    }
};
