
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

// --- HELPERS ---
const textToBinary = (text) => {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

const encodeMessage = (imageData, message, password) => {
    const data = imageData.data;
    
    const encryptedMessage = CryptoJS.AES.encrypt(message, password).toString();
    const binaryMessage = textToBinary(encryptedMessage);
    
    const marker = textToBinary('[SECRET_MSG]');
    const messageLength = textToBinary(String(binaryMessage.length).padStart(16, '0'));
    const fullMessage = marker + messageLength + binaryMessage;

    if (fullMessage.length > (data.length / 4) * 3) {
        throw new Error("Message too long for image");
    }

    let bitIndex = 0;

    for (let i = 0; i < data.length; i += 4) {
        for (let j = 0; j < 3; j++) { // R, G, B channels
            if (bitIndex < fullMessage.length) {
                let pixelValue = data[i + j];
                data[i + j] = (pixelValue & 0xFE) | parseInt(fullMessage[bitIndex], 2);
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
        const { imageData, message, password } = event.data;
        if (!password) {
             throw new Error("A password is required for the secret message.");
        }
        const modifiedImageData = encodeMessage(imageData, message, password);
        self.postMessage({ imageData: modifiedImageData }, [modifiedImageData.data.buffer]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
