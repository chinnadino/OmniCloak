
const MESSAGE_DELIMITER = "::EOF::";

// --- HELPERS ---
function textToBinary(text) {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
}

// --- MAIN WORKER LOGIC ---
self.onmessage = function (e) {
    const { imageData, message } = e.data;
    const { data, width, height } = imageData;

    const binaryMessage = textToBinary(message) + textToBinary(MESSAGE_DELIMITER);
    const messageLength = binaryMessage.length;

    // Use only RGB channels, so 3 bits per pixel.
    const capacity = Math.floor((width * height * 3));
    if (messageLength > capacity) {
        self.postMessage({ error: `Message too long for this image. Max length: ${capacity} bits.` });
        return;
    }

    let bitIndex = 0;
    for (let i = 0; i < data.length && bitIndex < messageLength; i += 4) {
        // R, G, B channels
        for (let j = 0; j < 3; j++) {
            if (bitIndex < messageLength) {
                const bit = parseInt(binaryMessage[bitIndex], 2);
                // Modify the least significant bit
                data[i + j] = (data[i + j] & 0xFE) | bit;
                bitIndex++;
            }
        }
        // Alpha channel (i + 3) is skipped
    }

    self.postMessage({ encodedImageData: imageData }, [imageData.data.buffer]);
};


    