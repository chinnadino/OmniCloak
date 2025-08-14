// public/image-decode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

function binaryToText(binary) {
    const bytes = binary.match(/.{1,8}/g) || [];
    return bytes.map(byte => String.fromCharCode(parseInt(byte, 2))).join('');
}


self.onmessage = function(e) {
    const { imageDataUrl, password } = e.data;

    try {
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
            
            let binaryMessage = '';
            let lengthStr = '';
            let messageLength = null;
            let delimiter = '//';
            let foundDelimiter = false;

            for (let i = 0; i < pixels.length; i += 4) {
                for (let j = 0; j < 3; j++) { // R, G, B channels
                    binaryMessage += (pixels[i + j] & 1).toString();

                    if (!foundDelimiter) {
                        // Check if the current binary string ends with the delimiter's binary representation
                        const currentText = binaryToText(binaryMessage);
                        if (currentText.endsWith(delimiter)) {
                            foundDelimiter = true;
                            lengthStr = currentText.slice(0, -delimiter.length);
                            messageLength = parseInt(lengthStr, 10);
                            
                            if (isNaN(messageLength)) {
                                self.postMessage({ error: "Could not find valid message length in image." });
                                return;
                            }
                            // Reset binary message to start collecting the actual message content
                            binaryMessage = '';
                        }
                    } else if (messageLength !== null && binaryMessage.length === messageLength * 8) {
                        // We have collected the full message
                        i = pixels.length; // Break outer loop
                        break; // Break inner loop
                    }
                }
            }

            if (!foundDelimiter || messageLength === null) {
                self.postMessage({ error: "Could not find a hidden message." });
                return;
            }
            
            let finalMessage = binaryToText(binaryMessage);

            // Check if message is encrypted
            const isEncrypted = finalMessage.startsWith('U2FsdGVkX1');

            if (isEncrypted) {
                if (!password) {
                    self.postMessage({ error: "Message is encrypted, but no password was provided." });
                    return;
                }
                try {
                    const bytes = CryptoJS.AES.decrypt(finalMessage, password);
                    const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
                    if (!decryptedMessage) {
                       throw new Error("Decryption failed. Please check your password.");
                    }
                    finalMessage = decryptedMessage;
                } catch (err) {
                    self.postMessage({ error: "Decryption failed. Please check your password." });
                    return;
                }
            }
            
            self.postMessage({ message: finalMessage });
        };

        img.onerror = () => {
            self.postMessage({ error: "Failed to load image." });
        };

        img.src = imageDataUrl;

    } catch (error) {
        console.error("Decoding error:", error);
        self.postMessage({ error: error.message || 'An unknown decoding error occurred.' });
    }
};
