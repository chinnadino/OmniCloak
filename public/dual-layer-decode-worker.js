
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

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

const decodeMessage = (imageData, password) => {
    const data = imageData.data;
    let binaryString = '';

    for (let i = 0; i < data.length; i += 4) {
        for (let j = 0; j < 3; j++) {
            binaryString += (data[i + j] & 1);
        }
    }

    const marker = textToBinary('[SECRET_MSG]');
    const markerIndex = binaryString.indexOf(marker);

    if (markerIndex === -1) {
        throw new Error("Secret message marker not found.");
    }
    
    const lengthStartIndex = markerIndex + marker.length;
    const lengthEndIndex = lengthStartIndex + (16 * 8); // 16 chars for length
    const lengthBinary = binaryString.substring(lengthStartIndex, lengthEndIndex);
    const messageLength = parseInt(binaryToText(lengthBinary), 10);
    
    if (isNaN(messageLength)) {
        throw new Error("Could not parse secret message length.");
    }
    
    const messageStartIndex = lengthEndIndex;
    const messageEndIndex = messageStartIndex + messageLength;
    const messageBinary = binaryString.substring(messageStartIndex, messageEndIndex);
    
    const encryptedMessage = binaryToText(messageBinary);
    
    try {
        const bytes = CryptoJS.AES.decrypt(encryptedMessage, password);
        const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
        if (!decryptedMessage) {
             throw new Error("Incorrect password");
        }
        return decryptedMessage;
    } catch (e) {
         throw new Error("Incorrect password");
    }
};

// --- MAIN WORKER ---
self.onmessage = (event) => {
    try {
        const { imageData, password } = event.data;
         if (!password) {
            throw new Error("A password is required to decode the secret message.");
        }
        const message = decodeMessage(imageData, password);
        self.postMessage({ message });
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
