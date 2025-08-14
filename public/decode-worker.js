// public/decode-worker.js

const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";

// Simple XOR decryption (it's the same as encryption)
const xorDecrypt = (data, key) => {
  const keyBytes = new TextEncoder().encode(key);
  const dataBytes = new Uint8Array(data);
  const decryptedBytes = new Uint8Array(dataBytes.length);

  for (let i = 0; i < dataBytes.length; i++) {
    decryptedBytes[i] = dataBytes[i] ^ keyBytes[i % keyBytes.length];
  }
  return decryptedBytes;
};

// --- Steganography Functions (for images) ---
const decodeMessageFromImage = async ({ imageDataUrl, password }) => {
  try {
    const response = await fetch(imageDataUrl);
    const blob = await response.blob();
    const imageBitmap = await createImageBitmap(blob);
    
    const { width, height } = imageBitmap;
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Failed to get OffscreenCanvas context");
    }

    ctx.drawImage(imageBitmap, 0, 0);
    const imageData = ctx.getImageData(0, 0, width, height);
    const { data } = imageData;

    let charCodes = [];
    let finished = false;

    for (let i = 0; !finished; i++) {
      let charCode = 0;
      for (let j = 0; j < 8; j++) {
        const dataIndex = (i * 8 + j) * 4 + 3; // Get from alpha channel
        if (dataIndex >= data.length) {
            finished = true;
            break;
        }
        const bit = data[dataIndex] & 1;
        charCode |= bit << j;
      }

      if (charCode === 0) {
        finished = true;
      } else {
        charCodes.push(charCode);
      }
    }
    
    let message = charCodes.map(code => String.fromCharCode(code)).join('');

    if (password) {
        // The message was stored as a string of byte values, convert it back
        const encryptedBytes = new Uint8Array(message.length);
        for(let i=0; i < message.length; i++) {
            encryptedBytes[i] = message.charCodeAt(i);
        }
        
        try {
            const decryptedBytes = xorDecrypt(encryptedBytes, password);
            message = new TextDecoder().decode(decryptedBytes);
        } catch(e) {
            throw new Error("Decryption failed. Check your password.");
        }
    }
    
    self.postMessage({ message });

  } catch (e) {
    self.postMessage({ error: e.message || "An unknown error occurred during image decoding."});
  }
};


// --- File Cloaking Functions (for any file type) ---
const uncloakMessageFromFile = ({ fileBuffer, password }) => {
  try {
    const fileBytes = new Uint8Array(fileBuffer);
    const headerBytes = new TextEncoder().encode(SECRET_HEADER);
    let messageStartIndex = -1;

    // Naive search for the header
    for (let i = 0; i <= fileBytes.length - headerBytes.length; i++) {
        let found = true;
        for (let j = 0; j < headerBytes.length; j++) {
            if (fileBytes[i + j] !== headerBytes[j]) {
                found = false;
                break;
            }
        }
        if (found) {
            messageStartIndex = i + headerBytes.length;
            break;
        }
    }

    if (messageStartIndex === -1) {
      throw new Error("No secret message found.");
    }
    
    let messageBytes = fileBytes.slice(messageStartIndex);
    let message;

    if (password) {
        try {
            const decryptedBytes = xorDecrypt(messageBytes, password);
            message = new TextDecoder().decode(decryptedBytes);
        } catch(e) {
            throw new Error("Decryption failed. Please check your password.");
        }
    } else {
        try {
            message = new TextDecoder("utf-8", { fatal: true }).decode(messageBytes);
        } catch(e) {
             throw new Error("The hidden message in this file is encrypted, but no password was provided.");
        }
    }
    
    self.postMessage({ message });

  } catch (e) {
    self.postMessage({ error: e.message || "An unknown error occurred during file uncloaking." });
  }
};


// --- File Decryption Functions (for FileCryptor) ---
const decryptEntireFile = ({ fileBuffer, password }) => {
    if (!password) {
        return self.postMessage({ error: "A password is required to decrypt this file." });
    }
    try {
        const decryptedBytes = xorDecrypt(new Uint8Array(fileBuffer), password);
        // We can't know the original file type, so we return a generic blob
        const decryptedBlob = new Blob([decryptedBytes]);
        self.postMessage({ decryptedBlob });
    } catch(e) {
        self.postMessage({ error: "Decryption failed. Check your password."});
    }
};


self.onmessage = (event) => {
  const { imageDataUrl, fileBuffer, password } = event.data;

  if (imageDataUrl) {
    // SCENARIO 1: Decode from Image (Image Cloak, Multimodal Cloak)
    decodeMessageFromImage({ imageDataUrl, password });
  } else if (fileBuffer) {
    // To distinguish between a cloaked file and a fully encrypted file,
    // we search for the header. If it's not there, we assume full encryption.
    const fileBytes = new Uint8Array(fileBuffer);
    const headerBytes = new TextEncoder().encode(SECRET_HEADER);
    let foundHeader = false;
    for (let i = 0; i <= fileBytes.length - headerBytes.length; i++) {
        let found = true;
        for (let j = 0; j < headerBytes.length; j++) {
            if (fileBytes[i + j] !== headerBytes[j]) {
                found = false;
                break;
            }
        }
        if (found) {
            foundHeader = true;
            break;
        }
    }

    if (foundHeader) {
        // SCENARIO 2: Extract appended message (File Cloak, Multimodal Cloak)
        uncloakMessageFromFile({ fileBuffer, password });
    } else {
        // SCENARIO 3: Decrypt entire file (File Cryptor)
        decryptEntireFile({ fileBuffer, password });
    }
  } else {
    self.postMessage({
      error: "No image data or file buffer provided for decoding.",
    });
  }
};
