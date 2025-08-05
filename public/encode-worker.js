self.onmessage = (e) => {
  const { imageData, message } = e.data;
  const data = imageData.data;

  // Each character is 16 bits (2 bytes)
  const bitsPerChar = 16;
  const messageBitLength = message.length * bitsPerChar;
  
  // We need 32 bits to store the length of the message
  const lengthHeaderBitLength = 32;
  const totalBitsNeeded = lengthHeaderBitLength + messageBitLength;

  // Each pixel (4 bytes in the data array) can store 1 bit in our case (in the LSB of the blue channel)
  const imageCapacityInBits = data.length / 4;

  if (totalBitsNeeded > imageCapacityInBits) {
    self.postMessage({ error: 'Message is too long for this image.' });
    return;
  }
  
  // 1. Convert message to a binary string
  let binaryMessage = '';
  for (let i = 0; i < message.length; i++) {
    const charCode = message.charCodeAt(i);
    // Use 16 bits for each character to support a wider range of characters
    binaryMessage += charCode.toString(2).padStart(bitsPerChar, '0');
  }

  // 2. Encode the length of the binary message (32 bits)
  const lengthBinary = binaryMessage.length.toString(2).padStart(lengthHeaderBitLength, '0');
  
  // Start encoding right after the header
  let dataIndex = 0;
  
  // Encode the length header
  for (let i = 0; i < lengthHeaderBitLength; i++) {
    // Modify the LSB of the blue channel
    data[dataIndex + 2] = (data[dataIndex + 2] & 254) | parseInt(lengthBinary[i], 2);
    dataIndex += 4;
  }

  // 3. Encode the message itself
  for (let i = 0; i < binaryMessage.length; i++) {
    // Modify the LSB of the blue channel
    data[dataIndex + 2] = (data[dataIndex + 2] & 254) | parseInt(binaryMessage[i], 2);
    dataIndex += 4;
  }

  self.postMessage({ imageData, fileType: e.data.fileType }, [imageData.data.buffer]);
};
