
// --- HELPERS ---
const binaryToText = (binary) => {
    const chars = [];
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substring(i, i + 8);
        if (byte.length === 8) {
            chars.push(String.fromCharCode(parseInt(byte, 2)));
        }
    }
    return chars.join('');
};

const decodeMessage = (imageData) => {
    const data = imageData.data;
    let binaryString = '';

    for (let i = 0; i < data.length; i += 4) {
        for (let j = 0; j < 3; j++) {
            binaryString += (data[i + j] & 1);
        }
    }
    
    const marker = textToBinary('[DECOY_MSG]');
    const markerIndex = binaryString.indexOf(marker);

    if (markerIndex === -1) {
        throw new Error("Decoy message marker not found.");
    }
    
    const lengthStartIndex = markerIndex + marker.length;
    const lengthEndIndex = lengthStartIndex + (16 * 8); // 16 characters for length, 8 bits each
    const lengthBinary = binaryString.substring(lengthStartIndex, lengthEndIndex);
    
    const messageLengthStr = binaryToText(lengthBinary);
    const messageLength = parseInt(messageLengthStr, 10);
    
    if (isNaN(messageLength)) {
        throw new Error("Could not parse message length.");
    }
    
    const messageStartIndex = lengthEndIndex;
    const messageEndIndex = messageStartIndex + messageLength;
    const messageBinary = binaryString.substring(messageStartIndex, messageEndIndex);
    
    return binaryToText(messageBinary);
};

// --- MAIN WORKER ---
self.onmessage = (event) => {
    try {
        const { imageData } = event.data;
        const message = decodeMessage(imageData);
        self.postMessage({ message });
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
