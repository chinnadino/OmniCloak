self.onmessage = (e) => {
  const { imageData } = e.data;
  const data = imageData.data;
  
  const lengthHeaderBitLength = 32;
  const bitsPerChar = 16;

  // Check if image has enough data for even the length header
  if (data.length < lengthHeaderBitLength * 4) {
      self.postMessage({ error: 'Image data is corrupted or incomplete.' });
      return;
  }
  
  // 1. Decode the length of the message
  let lengthBinary = '';
  let dataIndex = 0;
  for (let i = 0; i < lengthHeaderBitLength; i++) {
    lengthBinary += (data[dataIndex + 2] & 1);
    dataIndex += 4;
  }
  const messageBitLength = parseInt(lengthBinary, 2);

  // Safety check: if decoded length is nonsensical or too large for the image
  if (isNaN(messageBitLength) || messageBitLength <= 0 || (lengthHeaderBitLength + messageBitLength) > data.length / 4) {
      self.postMessage({ message: '' }); // Or post an error
      return;
  }
  
  // 2. Decode the message itself
  let binaryMessage = '';
  for (let i = 0; i < messageBitLength; i++) {
    if (dataIndex >= data.length) {
       self.postMessage({ error: 'Image data is corrupted or incomplete.' });
       return;
    }
    binaryMessage += (data[dataIndex + 2] & 1);
    dataIndex += 4;
  }
  
  // 3. Convert binary string back to characters
  let message = '';
  for (let i = 0; i < binaryMessage.length; i += bitsPerChar) {
    const charBinary = binaryMessage.substring(i, i + bitsPerChar);
    const charCode = parseInt(charBinary, 2);
    message += String.fromCharCode(charCode);
  }

  if (message) {
    self.postMessage({ message });
  } else {
    self.postMessage({ message: '' }); // No message found
  }
};
