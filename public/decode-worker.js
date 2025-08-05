self.onmessage = function (event) {
    const { imageData } = event.data;
    const data = imageData.data;

    let binaryLength = '';
    // Read the first 32 bits to get the message length
    for (let i = 0; i < 32; i++) {
        const pixelIndex = i * 4;
        if(pixelIndex + 2 >= data.length) {
            postMessage({ message: null, error: 'Image is too small to contain a message.' });
            return;
        }
        binaryLength += data[pixelIndex + 2] & 1;
    }

    const messageLengthInBits = parseInt(binaryLength, 2);

    if (isNaN(messageLengthInBits) || messageLengthInBits <= 0) {
        postMessage({ message: "" }); // No message found
        return;
    }
    
    // 32 bits for length + message bits
    const totalBits = 32 + messageLengthInBits;
    if (totalBits > data.length * 4) {
        postMessage({ message: null, error: 'Image data is corrupted or incomplete.' });
        return;
    }

    let binaryMessage = '';
    // Start reading after the 32-bit length prefix
    for (let i = 32; i < totalBits; i++) {
         const pixelIndex = i * 4;
         binaryMessage += data[pixelIndex + 2] & 1;
    }

    let message = '';
    // Chars are 16 bits long
    for (let i = 0; i < binaryMessage.length; i += 16) {
        const binaryChar = binaryMessage.substring(i, i + 16);
        if (binaryChar.length === 16) {
            const charCode = parseInt(binaryChar, 2);
            message += String.fromCharCode(charCode);
        }
    }
    
    if (message) {
        postMessage({ message });
    } else {
        postMessage({ message: "" }); // No valid message decoded
    }
};
