// Helper function to convert text to a binary string
const textToBinary = (text) => {
  return text
    .split('')
    .map((char) => char.charCodeAt(0).toString(2).padStart(8, '0'))
    .join('');
};

// Helper function to convert a binary string to text
const binaryToText = (binary) => {
  return binary
    .match(/.{1,8}/g)
    .map((byte) => String.fromCharCode(parseInt(byte, 2)))
    .join('');
};

const findMarker = (imageData, markerBinary) => {
  const data = imageData.data;
  const markerLength = markerBinary.length;
  let bitStream = '';
  let foundIndex = -1;

  for (let i = 0; i < data.length; i++) {
    if ((i + 1) % 4 === 0) continue; // Skip alpha channel
    bitStream += (data[i] & 1).toString();

    if (bitStream.length > markerLength) {
      bitStream = bitStream.slice(1);
    }

    if (bitStream === markerBinary) {
      foundIndex = i + 1;
      break;
    }
  }
  return foundIndex;
};

const extractBits = (imageData, startIndex, length) => {
  const data = imageData.data;
  let bits = '';
  let currentIndex = startIndex;

  while (bits.length < length) {
    if (currentIndex >= data.length) {
      throw new Error('Reached end of image data while extracting bits.');
    }
    if ((currentIndex + 1) % 4 !== 0) { // Skip alpha
      bits += (data[currentIndex] & 1).toString();
    }
    currentIndex++;
  }
  return { bits, nextIndex: currentIndex };
};

const decodeMessage = (imageData, level, password) => {
  const marker = level === 'decoy' ? '[DECOY_MSG]' : '[SECRET_MSG]';
  const markerBinary = textToBinary(marker);

  // 1. Find the marker
  const markerEndIndex = findMarker(imageData, markerBinary);
  if (markerEndIndex === -1) {
    throw new Error(`Could not find the ${marker} marker.`);
  }

  // 2. Extract password length and password
  const { bits: passwordLengthBinary, nextIndex: passwordStartIndex } = extractBits(imageData, markerEndIndex, 16);
  const passwordLength = parseInt(passwordLengthBinary, 2);
  const { bits: passwordBinary, nextIndex: messageLengthStartIndex } = extractBits(imageData, passwordStartIndex, passwordLength);
  const embeddedPassword = binaryToText(passwordBinary);

  // 3. Compare passwords
  if (embeddedPassword !== password) {
    throw new Error('Incorrect password.');
  }

  // 4. Extract message length and message
  const { bits: messageLengthBinary, nextIndex: messageStartIndex } = extractBits(imageData, messageLengthStartIndex, 32);
  const messageLength = parseInt(messageLengthBinary, 2);
  const { bits: messageBinary } = extractBits(imageData, messageStartIndex, messageLength);
  let extractedMessage = binaryToText(messageBinary);

  // 5. Decrypt message if a password was used
  if (password) {
    try {
      const decryptedBytes = CryptoJS.AES.decrypt(extractedMessage, password);
      const decryptedMessage = decryptedBytes.toString(CryptoJS.enc.Utf8);
      if (!decryptedMessage) {
        // This can happen if the password is wrong but decryption doesn't throw
        throw new Error('Decryption failed, likely due to incorrect password.');
      }
      extractedMessage = decryptedMessage;
    } catch (e) {
      throw new Error('Decryption failed. The password may be incorrect or the data is corrupt.');
    }
  }

  return extractedMessage;
};

// Worker message handler
self.onmessage = (event) => {
  try {
    importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');
    const { imageData, password, level } = event.data;
    const message = decodeMessage(imageData, level, password);
    self.postMessage({ level, message });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
