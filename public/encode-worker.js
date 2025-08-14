// public/encode-worker.js

const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";

// Simple XOR encryption
const xorEncrypt = (data, key) => {
  const keyBytes = new TextEncoder().encode(key);
  const dataBytes =
    typeof data === "string" ? new TextEncoder().encode(data) : data;
  const encryptedBytes = new Uint8Array(dataBytes.length);

  for (let i = 0; i < dataBytes.length; i++) {
    encryptedBytes[i] = dataBytes[i] ^ keyBytes[i % keyBytes.length];
  }
  return encryptedBytes;
};

// --- Steganography Functions (for images) ---
const encodeMessageInImage = async ({ imageDataUrl, message, password }) => {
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
    const { data } = imageData; // data is a Uint8ClampedArray

    let finalMessage = message;
    if (password) {
      const encrypted = xorEncrypt(message, password);
      // Convert encrypted bytes to a string representation to handle all byte values
      finalMessage = Array.from(encrypted, (byte) =>
        String.fromCharCode(byte)
      ).join("");
    }

    // Add a delimiter to mark the end of the message
    finalMessage += "\0";

    if (finalMessage.length * 8 > data.length) {
      throw new Error("Message is too long for this image.");
    }

    // Embed the message
    for (let i = 0; i < finalMessage.length; i++) {
      const charCode = finalMessage.charCodeAt(i);
      for (let j = 0; j < 8; j++) {
        const bit = (charCode >> j) & 1;
        const dataIndex = (i * 8 + j) * 4 + 3; // Modify the alpha channel
        data[dataIndex] = (data[dataIndex] & 0xfe) | bit;
      }
    }

    ctx.putImageData(imageData, 0, 0);

    const encodedBlob = await canvas.convertToBlob({ type: "image/png" });
    self.postMessage({ encodedBlob });
  } catch (e) {
    self.postMessage({ error: e.message || "An unknown error occurred during image encoding." });
  }
};

// --- File Cloaking Functions (for any file type) ---
const cloakMessageInFile = ({ fileBuffer, message, password }) => {
  try {
    const fileBytes = new Uint8Array(fileBuffer);
    let messageBytes;
    
    if (password) {
        messageBytes = xorEncrypt(message, password);
    } else {
        messageBytes = new TextEncoder().encode(message);
    }
    
    const headerBytes = new TextEncoder().encode(SECRET_HEADER);
    
    const combinedBytes = new Uint8Array(
      fileBytes.length + headerBytes.length + messageBytes.length
    );

    combinedBytes.set(fileBytes, 0);
    combinedBytes.set(headerBytes, fileBytes.length);
    combinedBytes.set(messageBytes, fileBytes.length + headerBytes.length);

    const encodedBlob = new Blob([combinedBytes]);
    self.postMessage({ encodedBlob });
  } catch (e) {
    self.postMessage({ error: e.message || "An unknown error occurred during file cloaking." });
  }
};

// --- File Encryption Functions (for FileCryptor) ---
const encryptEntireFile = ({ fileBuffer, password }) => {
    if (!password) {
        return self.postMessage({ error: "A password is required for file encryption." });
    }
    try {
        const encryptedBytes = xorEncrypt(new Uint8Array(fileBuffer), password);
        const encodedBlob = new Blob([encryptedBytes]);
        self.postMessage({ encodedBlob });
    } catch (e) {
        self.postMessage({ error: e.message || "An unknown error occurred during file encryption."});
    }
};

self.onmessage = (event) => {
  const { imageDataUrl, fileBuffer, message, password } = event.data;

  if (imageDataUrl) {
    // SCENARIO 1: Image Steganography (Image Cloak, Multimodal Cloak)
    if (!message) {
      return self.postMessage({ error: "A message is required for steganography." });
    }
    encodeMessageInImage({ imageDataUrl, message, password });
  } else if (fileBuffer) {
    if (message === null) {
      // SCENARIO 2: Full File Encryption (File Cryptor)
      encryptEntireFile({ fileBuffer, password });
    } else {
      // SCENARIO 3: Append Message to File (File Cloak, Multimodal Cloak)
      if (!message) {
         return self.postMessage({ error: "A message is required to cloak in a file." });
      }
      cloakMessageInFile({ fileBuffer, message, password });
    }
  } else {
    self.postMessage({
      error: "No image data or file buffer provided.",
    });
  }
};
