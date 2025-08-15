// Helper function to convert text to a binary string
const textToBinary = (text) => {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

// Helper function to embed the message into image data at a specific offset
const encodeMessage = (imageData, message, password, level, startBit) => {
    const marker = level === 'decoy' ? '[DECOY_MSG]' : '[SECRET_MSG]';
    const dataToHide = `${marker}${password}[-PASSWORD-END-]${message}`;
    const binaryMessage = textToBinary(dataToHide);
    
    let bitIndex = startBit;

    if (bitIndex + binaryMessage.length > imageData.data.length * 8) {
        throw new Error('Message is too long for the remaining space in the image.');
    }

    for (let i = 0; i < binaryMessage.length; i++) {
        const pixelIndex = Math.floor(bitIndex / 3);
        const channelIndex = bitIndex % 3;
        
        if (pixelIndex * 4 + channelIndex >= imageData.data.length) {
             throw new Error('Ran out of image data during encoding.');
        }

        const pixelComponentIndex = pixelIndex * 4 + channelIndex;
        let value = imageData.data[pixelComponentIndex];
        
        // Modify the least significant bit
        if (binaryMessage[i] === '1') {
            value = value | 1;
        } else {
            value = value & ~1;
        }
        imageData.data[pixelComponentIndex] = value;
        bitIndex++;
    }

    // Add a terminator for the message layer
    const terminator = textToBinary(`[${level.toUpperCase()}_END]`);
    for (let i = 0; i < terminator.length; i++) {
        const pixelIndex = Math.floor(bitIndex / 3);
        const channelIndex = bitIndex % 3;

         if (pixelIndex * 4 + channelIndex >= imageData.data.length) {
             throw new Error('Ran out of image data for terminator.');
        }
        
        const pixelComponentIndex = pixelIndex * 4 + channelIndex;
        let value = imageData.data[pixelComponentIndex];

        if (terminator[i] === '1') {
            value = value | 1;
        } else {
            value = value & ~1;
        }
        imageData.data[pixelComponentIndex] = value;
        bitIndex++;
    }
    
    return { encodedImageData: imageData, nextAvailableBit: bitIndex };
};


self.onmessage = function (e) {
    try {
        const { imageData, decoyMessage, secretMessage, decoyPassword, secretPassword } = e.data;

        // 1. Encode the decoy message starting from the beginning.
        const { encodedImageData: decoyLayerData, nextAvailableBit } = encodeMessage(imageData, decoyMessage, decoyPassword, 'decoy', 0);

        // 2. Encode the secret message starting right after the decoy message ends.
        const { encodedImageData: finalImageData } = encodeMessage(decoyLayerData, secretMessage, secretPassword, 'secret', nextAvailableBit);

        self.postMessage({ encodedImageData: finalImageData }, [finalImageData.data.buffer]);
    } catch (err) {
        self.postMessage({ error: err.message });
    }
};
