
// --- HELPERS ---
const textToBinary = (text) => {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

const encodeMessage = (imageData, message) => {
    const binaryMessage = textToBinary(message);
    const data = imageData.data;
    let bitIndex = 0;

    const marker = textToBinary('[DECOY_MSG]');
    const messageLength = textToBinary(String(binaryMessage.length).padStart(16, '0'));
    const fullMessage = marker + messageLength + binaryMessage;

    if (fullMessage.length > (data.length / 4) * 3) {
        throw new Error("Message too long for image");
    }

    for (let i = 0; i < data.length; i += 4) {
        for (let j = 0; j < 3; j++) { // R, G, B channels
            if (bitIndex < fullMessage.length) {
                let pixelValue = data[i + j];
                let newPixelValue = (pixelValue & 0xFE) | parseInt(fullMessage[bitIndex], 2);
                data[i + j] = newPixelValue;
                bitIndex++;
            } else {
                break;
            }
        }
        if (bitIndex >= fullMessage.length) break;
    }
    return imageData;
};


// --- MAIN WORKER ---
self.onmessage = (event) => {
    try {
        const { imageData, message } = event.data;
        const modifiedImageData = encodeMessage(imageData, message);
        self.postMessage({ imageData: modifiedImageData }, [modifiedImageData.data.buffer]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
