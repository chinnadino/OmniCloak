// public/encode-worker.js

// A special header to mark the beginning of our hidden message.
const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";
const encoder = new TextEncoder();
const decoder = new TextDecoder();

// --- Main Message Handler ---
self.onmessage = async (event) => {
  const { imageDataUrl, fileBuffer, message, password } = event.data;
  try {
    let encodedBlob;
    if (imageDataUrl) {
      // Steganography: Hiding message in an image's pixel data
      encodedBlob = await handleImageSteganography(imageDataUrl, message, password);
    } else if (fileBuffer) {
      // File Cloaking: Appending message to a generic file
      encodedBlob = await handleFileCloak(fileBuffer, message, password);
    } else {
      throw new Error("No image or file buffer provided.");
    }
    self.postMessage({ encodedBlob });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};


// --- Steganography Logic for Images ---
const handleImageSteganography = async (imageDataUrl, message, password) => {
  const finalMessage = password ? await encryptMessage(message, password) : message;

  const canvas = new OffscreenCanvas(1, 1);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error("Could not get canvas context.");

  const blob = await fetch(imageDataUrl).then(res => res.blob());
  const imageBitmap = await createImageBitmap(blob);

  canvas.width = imageBitmap.width;
  canvas.height = imageBitmap.height;
  ctx.drawImage(imageBitmap, 0, 0);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = imageData;

  encodeMessageInPixels(data, finalMessage);

  ctx.putImageData(imageData, 0, 0);
  const encodedBlob = await canvas.convertToBlob({ type: 'image/png' });
  return encodedBlob;
};

// --- File Cloaking Logic for Generic Files ---
const handleFileCloak = async (fileBuffer, message, password) => {
  const messageToAppend = password ? await encryptMessage(message, password) : message;
  const messageBuffer = encoder.encode(SECRET_HEADER + messageToAppend);

  const originalFileArray = new Uint8Array(fileBuffer);
  const combinedBuffer = new Uint8Array(originalFileArray.length + messageBuffer.length);

  combinedBuffer.set(originalFileArray, 0);
  combinedBuffer.set(messageBuffer, originalFileArray.length);

  return new Blob([combinedBuffer], { type: 'application/octet-stream' });
};


// --- Pure Encryption for File Cryptor Tool ---
const handleFileEncryption = async (fileBuffer, password) => {
    if (!password) {
        throw new Error("A password is required for file encryption.");
    }
    const encryptedBuffer = await encryptFile(fileBuffer, password);
    return new Blob([encryptedBuffer], { type: 'application/octet-stream' });
}


// --- Helper Functions ---

function encodeMessageInPixels(pixelData, message) {
  const messageBinary = stringToBinary(message + '\0'); // Null terminator
  if (messageBinary.length > pixelData.length * 3) {
    throw new Error('Message is too long to hide in this image.');
  }

  for (let i = 0; i < messageBinary.length; i++) {
    const pixelIndex = Math.floor(i / 3);
    const channelIndex = i % 3;
    const bit = parseInt(messageBinary[i], 10);

    const dataIndex = pixelIndex * 4 + channelIndex;
    pixelData[dataIndex] = (pixelData[dataIndex] & 0xFE) | bit;
  }
}

function stringToBinary(str) {
  let binaryString = '';
  for (let i = 0; i < str.length; i++) {
    const charCode = str.charCodeAt(i);
    binaryString += charCode.toString(2).padStart(8, '0');
  }
  return binaryString;
}

// --- Web Crypto API Functions ---

async function getKey(password, salt) {
  const keyMaterial = await self.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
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

async function encryptMessage(secretMessage, password) {
  const salt = self.crypto.getRandomValues(new Uint8Array(16));
  const iv = self.crypto.getRandomValues(new Uint8Array(12));
  const key = await getKey(password, salt);
  const encryptedContent = await self.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    encoder.encode(secretMessage)
  );

  const encryptedBytes = new Uint8Array(encryptedContent);
  const resultBuffer = new Uint8Array(salt.length + iv.length + encryptedBytes.length);
  resultBuffer.set(salt, 0);
  resultBuffer.set(iv, salt.length);
  resultBuffer.set(encryptedBytes, salt.length + iv.length);

  return `encrypted::${bufferToBase64(resultBuffer)}`;
}

// Used for the FileCryptor tool
async function encryptFile(fileBuffer, password) {
    const salt = self.crypto.getRandomValues(new Uint8Array(16));
    const iv = self.crypto.getRandomValues(new Uint8Array(12));
    const key = await getKey(password, salt);

    const encryptedContent = await self.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        fileBuffer
    );
    
    const encryptedBytes = new Uint8Array(encryptedContent);
    const resultBuffer = new Uint8Array(salt.length + iv.length + encryptedBytes.length);
    resultBuffer.set(salt, 0);
    resultBuffer.set(iv, salt.length);
    resultBuffer.set(encryptedBytes, salt.length + iv.length);

    return resultBuffer;
}


function bufferToBase64(buffer) {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return self.btoa(binary);
}
