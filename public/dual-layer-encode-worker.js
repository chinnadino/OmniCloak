// Helper function to convert text to a binary string
const textToBinary = (text) => {
  return text
    .split('')
    .map((char) => char.charCodeAt(0).toString(2).padStart(8, '0'))
    .join('');
};

// Main encoding function
const encodeMessage = (
  imageData,
  level,
  password,
  message,
  startOffset
) => {
  const marker = level === 'decoy' ? '[DECOY_MSG]' : '[SECRET_MSG]';
  const markerBinary = textToBinary(marker);

  // Directly use the password, do not hash it for the check
  const passwordBinary = textToBinary(password);
  const passwordLengthBinary = passwordBinary.length.toString(2).padStart(16, '0');

  // Encrypt the message with the password IF a password is provided
  const encryptedMessage = password
    ? CryptoJS.AES.encrypt(message, password).toString()
    : message;
  const messageBinary = textToBinary(encryptedMessage);
  const messageLengthBinary = messageBinary.length.toString(2).padStart(32, '0');

  const binaryData =
    markerBinary +
    passwordLengthBinary +
    passwordBinary +
    messageLengthBinary +
    messageBinary;

  if (binaryData.length > (imageData.data.length - startOffset) * 0.75) {
    throw new Error('Message and metadata are too large for the image.');
  }

  const data = imageData.data;
  let dataIndex = startOffset;

  for (let i = 0; i < binaryData.length; i++) {
    const bit = parseInt(binaryData[i], 10);
    // Skip the alpha channel
    if ((dataIndex + 1) % 4 === 0) {
      dataIndex++;
    }
    // Embed the bit
    data[dataIndex] = (data[dataIndex] & 0xfe) | bit;
    dataIndex++;
  }

  // Return the new data and the end offset
  return {
    encodedImageData: imageData,
    endOffset: dataIndex,
  };
};

// Worker message handler
self.onmessage = (event) => {
  try {
    importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

    const {
      imageData,
      decoyMessage,
      secretMessage,
      decoyPassword,
      secretPassword,
    } = event.data;

    // 1. Encode the decoy message first
    const {
      encodedImageData: decoyLayerData,
      endOffset: decoyEndOffset,
    } = encodeMessage(
      imageData,
      'decoy',
      decoyPassword,
      decoyMessage,
      0
    );

    // 2. Encode the secret message, starting after the decoy message
    const {
      encodedImageData: finalImageData,
    } = encodeMessage(
      decoyLayerData,
      'secret',
      secretPassword,
      secretMessage,
      decoyEndOffset
    );

    self.postMessage({ encodedImageData: finalImageData }, [finalImageData.data.buffer]);
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
