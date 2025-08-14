// public/image-encode-worker.js

// Simple LSB Steganography using a 24-bit RGB canvas
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');


function textToBinary(text) {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
}

function binaryToText(binary) {
    const bytes = binary.match(/.{1,8}/g) || [];
    return bytes.map(byte => String.fromCharCode(parseInt(byte, 2))).join('');
}


self.onmessage = function(e) {
    const { imageDataUrl, message, password } = e.data;

    try {
        const finalMessage = password 
            ? CryptoJS.AES.encrypt(message, password).toString() 
            : message;

        // Add message length prefix with a delimiter
        const
        const messageToEncode = `${finalMessage.length}//${finalMessage}`;
        const binaryMessage = textToBinary(messageToEncode);

        const img = new Image();
        img.onload = () => {
            const canvas = new OffscreenCanvas(img.width, img.height);
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                self.postMessage({ error: "Could not get canvas context" });
                return;
            }
            ctx.drawImage(img, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const pixels = imageData.data;

            if (binaryMessage.length > pixels.length / 4 * 3) {
                self.postMessage({ error: 'Message is too long for this image.' });
                return;
            }

            let messageIndex = 0;
            for (let i = 0; i < pixels.length && messageIndex < binaryMessage.length; i += 4) {
                for (let j = 0; j < 3; j++) { // R, G, B channels
                    if (messageIndex < binaryMessage.length) {
                        pixels[i + j] = (pixels[i + j] & 0xFE) | parseInt(binaryMessage[messageIndex], 2);
                        messageIndex++;
                    }
                }
            }

            ctx.putImageData(imageData, 0, 0);
            
            canvas.convertToBlob({ type: 'image/png' }).then(blob => {
                 self.postMessage({ encodedBlob: blob });
            }).catch(err => {
                self.postMessage({ error: `Failed to create blob: ${err.message}` });
            });

        };

        img.onerror = () => {
            self.postMessage({ error: "Failed to load image." });
        };

        img.src = imageDataUrl;

    } catch (error) {
        console.error("Encoding error:", error);
        self.postMessage({ error: error.message || 'An unknown encoding error occurred.' });
    }
};
