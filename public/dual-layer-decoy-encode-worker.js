
// dual-layer-decoy-encode-worker.js

// A simple LSB encoder for the decoy message. No encryption.

const textToBinary = (text) => {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

const encodeMessage = (imageData, message) => {
    const messageBinary = textToBinary(`[DECOY_MSG]${message}[/DECOY_MSG]`);
    
    if (messageBinary.length > imageData.data.length * 0.375) {
        throw new Error('Message too long for this image');
    }

    const data = imageData.data;
    let bitIndex = 0;

    for (let i = 0; i < data.length; i += 4) { // Iterate over pixels
        for (let j = 0; j < 3; j++) { // Iterate over R, G, B channels
            if (bitIndex < messageBinary.length) {
                // Clear the LSB and set it to the message bit
                data[i + j] = (data[i + j] & 254) | parseInt(messageBinary[bitIndex], 2);
                bitIndex++;
            } else {
                return imageData; // Return early once message is encoded
            }
        }
    }
    return imageData;
};


self.onmessage = (event) => {
    try {
        const { imageData, message } = event.data;
        const modifiedImageData = encodeMessage(imageData, message);
        self.postMessage({ imageData: modifiedImageData }, [modifiedImageData.data.buffer]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
