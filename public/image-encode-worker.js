
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

self.onmessage = function (e) {
    const { imageData, message, password } = e.data;
    const data = imageData.data;
    const EOM_MARKER = '</~EOM~/>';

    try {
        let messageToEncode = message;
        if (password) {
            messageToEncode = CryptoJS.AES.encrypt(message, password).toString();
        }
        
        const finalMessage = messageToEncode + EOM_MARKER;

        const binaryMessage = finalMessage.split('').map(char => {
            return char.charCodeAt(0).toString(2).padStart(8, '0');
        }).join('');

        if (binaryMessage.length > data.length * 3) {
            throw new Error("Message too long for this image.");
        }

        let bitIndex = 0;
        for (let i = 0; i < data.length && bitIndex < binaryMessage.length; i += 4) {
            for (let j = 0; j < 3; j++) {
                if (bitIndex < binaryMessage.length) {
                    data[i + j] = (data[i + j] & 0xFE) | parseInt(binaryMessage[bitIndex], 2);
                    bitIndex++;
                }
            }
        }
        
        self.postMessage({ encodedImageData: imageData }, [imageData.data.buffer]);

    } catch (error) {
        self.postMessage({ error: error.message || 'An unknown error occurred during encoding.' });
    }
};
