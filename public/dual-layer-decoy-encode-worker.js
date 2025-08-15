
// This is free and unencumbered software released into the public domain.
// See accompanying file UNLICENSE or copy at http://unlicense.org/
// https://github.com/stegano/lsb.js

self.onmessage = function (event) {
    const { imageData, message } = event.data;
    try {
        const newImageData = encodeMessage(imageData, message);
        self.postMessage({ imageData: newImageData }, [newImageData.data.buffer]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};

const textToBinary = (text) => {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

const encodeMessage = (imageData, message) => {
    const data = imageData.data;
    const marker = "[DECOY_MSG]";
    const binaryMessage = textToBinary(marker + message);
    const messageLength = binaryMessage.length;

    if (messageLength > (data.length * 0.75)) {
        throw new Error('Message too long for image.');
    }

    let dataIndex = 0;
    for (let i = 0; i < messageLength; i++) {
        // Skip alpha channel
        if ((dataIndex + 1) % 4 === 0) {
            dataIndex++;
        }
        
        // Modify the least significant bit
        const bit = parseInt(binaryMessage[i], 10);
        data[dataIndex] &= 0xFE; // Clear the LSB
        data[dataIndex] |= bit;  // Set the LSB
        
        dataIndex++;
    }

    return imageData;
};
