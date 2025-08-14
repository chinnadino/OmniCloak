importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

self.onmessage = async (event) => {
    const { imageDataUrl, message, password } = event.data;
    
    try {
        if (!imageDataUrl || !message) {
            throw new Error("Missing image data or message for encoding.");
        }

        const finalMessage = password ? CryptoJS.AES.encrypt(message, password).toString() : message;

        const response = await fetch(imageDataUrl);
        const blob = await response.blob();
        const imageBitmap = await createImageBitmap(blob);

        const canvas = new OffscreenCanvas(imageBitmap.width, imageBitmap.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error('Could not get OffscreenCanvas context');
        }
        ctx.drawImage(imageBitmap, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        const binaryMessage = finalMessage.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('') + '00000000'; // Add null terminator

        if (binaryMessage.length > data.length * 3 / 8) {
            throw new Error("Message is too long to be encoded in this image.");
        }

        let dataIndex = 0;
        for (let i = 0; i < binaryMessage.length; i++) {
            const bit = parseInt(binaryMessage[i]);
            // Skip the alpha channel
            if ((dataIndex + 1) % 4 === 0) {
                dataIndex++;
            }
            data[dataIndex] = (data[dataIndex] & 0xFE) | bit; // Set the LSB
            dataIndex++;
        }

        ctx.putImageData(imageData, 0, 0);
        const encodedBlob = await canvas.convertToBlob({ type: 'image/png' });

        self.postMessage({ encodedBlob });
    } catch (e) {
        self.postMessage({ error: e instanceof Error ? e.message : 'An unknown encoding error occurred.' });
    }
};
