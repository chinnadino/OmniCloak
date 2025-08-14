
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/pako/2.1.0/pako.min.js');
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');


const deriveKey = async (password, salt) => {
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
};

const decryptMessage = async (encryptedData, password) => {
    const salt = encryptedData.slice(0, 16);
    const iv = encryptedData.slice(16, 28); // 12 bytes for GCM
    const data = encryptedData.slice(28);
    
    try {
        const key = await deriveKey(password, salt);
        const decrypted = await self.crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: iv },
            key,
            data
        );
        return new TextDecoder().decode(decrypted);
    } catch(e) {
        // This likely means the password was wrong
        throw new Error('Decryption failed. Check password.');
    }
};

self.onmessage = async (event) => {
  const { fileBuffer, password } = event.data;

  try {
    const zip = await JSZip.loadAsync(fileBuffer);
    const messageFile = zip.file('secret.txt');
    const cloakedFile = zip.file(/.*/)[1]
    
    if (!messageFile) {
        throw new Error('No secret message found in this file.');
    }

    const messageContent = await messageFile.async('uint8array');

    // Check if the message is encrypted
    const enc = new TextDecoder("utf-8");
    const marker = enc.decode(messageContent.slice(0, 12));
    
    let secretMessage;
    if (marker === '::ENCRYPTED::') {
        if (!password) {
            throw new Error('This message is encrypted. A password is required.');
        }
        const encryptedData = messageContent.slice(12);
        secretMessage = await decryptMessage(encryptedData, password);
    } else {
        // Plaintext
        secretMessage = enc.decode(messageContent);
    }
    
    self.postMessage({ message: secretMessage });

  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
