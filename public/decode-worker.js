
// crypto-js is an optional dependency. We will only use it if a password is provided.
try {
  self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');
} catch (e) {
  // It's okay if this fails, we only need it for password-protected messages.
  console.info("CryptoJS not loaded. Only non-password protected messages can be processed.");
}


const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";

self.onmessage = async (event) => {
  const { imageDataUrl, fileBuffer, password } = event.data;

  try {
    if (imageDataUrl) {
      // --- Image Decoding Logic ---
      const message = await decodeFromImage(imageDataUrl, password);
      self.postMessage({ message });
    } else if (fileBuffer) {
      // --- File Decoding Logic ---
       if (isFullFileEncryption(fileBuffer)) {
         // This is for File Cryptor
         if (!password) throw new Error("A password is required to decrypt this file.");
         if (typeof CryptoJS === 'undefined') throw new Error("CryptoJS library is missing. Cannot perform decryption.");
         const decryptedBlob = decryptFullFile(fileBuffer, password);
         self.postMessage({ decryptedBlob });
       } else {
         // This is for File Cloak / Multimodal Cloak
         const message = await decodeFromFile(fileBuffer, password);
         self.postMessage({ message });
       }
    } else {
      throw new Error("No data provided to decode.");
    }
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};


// =======================================================
//                IMAGE DECODING HELPERS
// =======================================================

async function decodeFromImage(imageDataUrl, password) {
    const imageBitmap = await createImageBitmapFromUrl(imageDataUrl);
    const { width, height } = imageBitmap;

    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imageBitmap, 0, 0);
    const imageData = ctx.getImageData(0, 0, width, height);
    const { data } = imageData;

    let binaryMessage = "";
    for (let i = 0; i < data.length; i += 4) {
        for (let j = 0; j < 3; j++) {
            binaryMessage += (data[i + j] & 1).toString();
        }
    }

    let jsonMessage = "";
    for (let i = 0; i < binaryMessage.length; i += 8) {
        const byte = binaryMessage.slice(i, i + 8);
        if (byte.length === 8) {
            const charCode = parseInt(byte, 2);
            jsonMessage += String.fromCharCode(charCode);
        }
    }
    
    // Find the end-of-message marker
    const endIndex = jsonMessage.indexOf('\0');
    if (endIndex === -1) {
        throw new Error("No message found in image.");
    }

    const finalMessage = jsonMessage.slice(0, endIndex);

    // If no password, return the message (it might be encrypted or plain)
    if (!password) {
        // Simple check to see if it looks like a JSON object from CryptoJS
        if (finalMessage.startsWith('{"iv":') && finalMessage.includes('ciphertext')) {
            throw new Error("This message is encrypted. A password is required.");
        }
        return finalMessage;
    }

    // If password is provided, try to decrypt
    if (typeof CryptoJS === 'undefined') {
        throw new Error("CryptoJS library is missing. Cannot perform decryption.");
    }

    try {
        const bytes = CryptoJS.AES.decrypt(finalMessage, password);
        const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
        if (!decryptedMessage) {
            throw new Error("Decryption failed. Please check your password.");
        }
        return decryptedMessage;
    } catch (e) {
        throw new Error("Decryption failed. Please check your password.");
    }
}


async function createImageBitmapFromUrl(url) {
  const response = await fetch(url);
  const blob = await response.blob();
  return await createImageBitmap(blob);
}


// =======================================================
//                  FILE DECODING HELPERS
// =======================================================

function isFullFileEncryption(buffer) {
  // A simple heuristic: if the file does NOT contain the secret header,
  // we assume it's a fully encrypted file from the File Cryptor tool.
  const bufferStr = new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(buffer.slice(-100)));
  return !bufferStr.includes(SECRET_HEADER);
}

function decryptFullFile(fileBuffer, password) {
  const dataView = new DataView(fileBuffer);
  // Assuming the salt is the first 16 bytes and IV is the next 16
  const salt = new Uint8Array(fileBuffer, 0, 16);
  const iv = new Uint8Array(fileBuffer, 16, 16);
  const encryptedData = new Uint8Array(fileBuffer, 32);

  const key = CryptoJS.PBKDF2(password, CryptoJS.lib.WordArray.create(salt), {
      keySize: 256 / 32,
      iterations: 1000
  });

  const decrypted = CryptoJS.AES.decrypt({
      ciphertext: CryptoJS.lib.WordArray.create(encryptedData)
  }, key, {
      iv: CryptoJS.lib.WordArray.create(iv),
      padding: CryptoJS.pad.Pkcs7,
      mode: CryptoJS.mode.CBC
  });
  
  const decryptedBytes = wordArrayToUint8Array(decrypted);
  if (!decryptedBytes || decryptedBytes.length === 0) {
      throw new Error("Decryption failed. Please check your password and file integrity.");
  }
  return new Blob([decryptedBytes]);
}


async function decodeFromFile(fileBuffer, password) {
  const fileArray = new Uint8Array(fileBuffer);
  const fileStr = new TextDecoder("utf-8", { fatal: false }).decode(fileArray);

  const headerIndex = fileStr.lastIndexOf(SECRET_HEADER);
  if (headerIndex === -1) {
    throw new Error("No secret message found.");
  }

  // The actual message starts right after the header
  const messageStartIndex = headerIndex + SECRET_HEADER.length;
  // We need to use the original buffer to get the message, as converting to string can corrupt binary data
  const messageArray = fileArray.subarray(messageStartIndex);
  const messageWithMaybePadding = new TextDecoder("utf-8").decode(messageArray);

  // Remove potential null character padding
  const nullCharIndex = messageWithMaybePadding.indexOf('\0');
  const message = nullCharIndex !== -1 ? messageWithMaybePadding.substring(0, nullCharIndex) : messageWithMaybePadding;

  if (!password) {
     if (message.startsWith('{"iv":') && message.includes('ciphertext')) {
        throw new Error("This message is encrypted. A password is required.");
     }
     return message;
  }

  if (typeof CryptoJS === 'undefined') {
    throw new Error("CryptoJS library is missing. Cannot perform decryption.");
  }

  try {
      const bytes = CryptoJS.AES.decrypt(message, password);
      const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
      if (!decryptedMessage) {
        throw new Error("Decryption failed. Please check your password.");
      }
      return decryptedMessage;
  } catch (e) {
      throw new Error("Decryption failed. Please check your password.");
  }
}

function wordArrayToUint8Array(wordArray) {
    const l = wordArray.sigBytes;
    const words = wordArray.words;
    const result = new Uint8Array(l);
    var i = 0, j = 0;
    while (true) {
        if (i == l)
            break;
        var w = words[j++];
        result[i++] = (w & 0xff000000) >>> 24;
        if (i == l)
            break;
        result[i++] = (w & 0x00ff0000) >>> 16;
        if (i == l)
            break;
        result[i++] = (w & 0x0000ff00) >>> 8;
        if (i == l)
            break;
        result[i++] = (w & 0x000000ff);
    }
    return result;
}
