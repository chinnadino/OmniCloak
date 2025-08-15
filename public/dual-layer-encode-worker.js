
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

const SECRET_MSG_MARKER = "[SECRET_MSG]";
const PASS_MARKER = "[PASS]";
const END_MARKER = "[END]";

// Helper function to convert a string to its binary representation
const textToBinary = (text) => {
  return text.split('').map(char => {
    return char.charCodeAt(0).toString(2).padStart(8, '0');
  }).join('');
};

// Helper function to convert a binary string to its text representation
const binaryToText = (binary) => {
  const chars = [];
  for (let i = 0; i < binary.length; i += 8) {
    const byte = binary.substr(i, 8);
    if (byte.length === 8) {
      chars.push(String.fromCharCode(parseInt(byte, 2)));
    }
  }
  return chars.join('');
};

// Main encoding function
const encodeMessage = ({ imageData, message, password }) => {
    const data = imageData.data;
    
    // Encrypt the message with the password if provided
    const encryptedMessage = password ? CryptoJS.AES.encrypt(message, password).toString() : message;

    // Create the full payload with markers
    const payload = SECRET_MSG_MARKER + PASS_MARKER + (password ? '1' : '0') + encryptedMessage + END_MARKER;
    const binaryPayload = textToBinary(payload);

    // Check if the message is too long for the image
    if (binaryPayload.length > data.length * 3 / 8) {
      throw new Error("Secret message is too long for this image.");
    }
    
    // Embed the binary payload into the image data
    let dataIndex = 0;
    for (let i = 0; i < binaryPayload.length; i++) {
        const bit = binaryPayload[i];
        // Skip the alpha channel (every 4th value)
        if ((dataIndex + 1) % 4 === 0) {
            dataIndex++;
        }
        
        // Modify the LSB of the color channel
        data[dataIndex] = (data[dataIndex] & 0xFE) | parseInt(bit, 10);
        dataIndex++;
    }
    
    return imageData;
};


self.onmessage = (event) => {
    try {
        const { imageData, message, password } = event.data;
        const finalImageData = encodeMessage({ imageData, message, password });
        self.postMessage({ imageData: finalImageData }, [finalImageData.data.buffer]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
