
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

const encryptMessage = async (message, password) => {
  const salt = self.crypto.getRandomValues(new Uint8Array(16));
  const iv = self.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const enc = new TextEncoder();

  const encrypted = await self.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    enc.encode(message)
  );

  const encryptedData = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
  encryptedData.set(salt, 0);
  encryptedData.set(iv, salt.length);
  encryptedData.set(new Uint8Array(encrypted), salt.length + iv.length);
  
  return encryptedData;
};


self.onmessage = async (event) => {
  const { fileBuffer, fileName, message, password } = event.data;

  try {
    const zip = new JSZip();
    zip.file(fileName, fileBuffer);

    let messageContent;
    const enc = new TextEncoder();

    if (password) {
      const encryptedData = await encryptMessage(message, password);
      // Prepend a marker to indicate encryption
      const marker = enc.encode('::ENCRYPTED::');
      messageContent = new Uint8Array(marker.length + encryptedData.length);
      messageContent.set(marker, 0);
      messageContent.set(encryptedData, marker.length);
    } else {
      messageContent = enc.encode(message);
    }

    zip.file('secret.txt', messageContent);

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    self.postMessage({ zipBlob });

  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
