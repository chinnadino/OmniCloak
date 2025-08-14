
// public/image-encode-worker.js

// Simple logger for the worker
const log = (...args) => console.log('[ImageEncodeWorker]', ...args);

// --- Steganography Core ---
// This is the main function that hides the message in the image.
function encodeMessageInImageData(imageData, message) {
    const data = imageData.data;
    const messageBinary = message.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');

    const messageLengthBinary = messageBinary.length.toString(2).padStart(16, '0');
    const fullMessage = messageLengthBinary + messageBinary;

    if (fullMessage.length > data.length / 8 * 3) {
        throw new Error('Message is too long for this image.');
    }

    let dataIndex = 0;
    for (let i = 0; i < fullMessage.length; i++) {
        const bit = parseInt(fullMessage[i], 10);

        // We only modify the RGB channels, not the Alpha channel
        while ((dataIndex + 1) % 4 === 0) {
            dataIndex++;
        }
        
        if (dataIndex >= data.length) {
             throw new Error('Ran out of image data to write message.');
        }

        // Clear the LSB and then set it to the message bit
        data[dataIndex] = (data[dataIndex] & 0xFE) | bit;
        dataIndex++;
    }

    return imageData;
}


// --- Main Worker Logic ---
// This is the entry point for the web worker.
self.onmessage = async (event) => {
    log("Received job with data:", event.data);
    const { imageDataUrl, message, password } = event.data;

    let finalMessage = message;

    try {
        // If a password is provided, encrypt the message first.
        if (password) {
            log("Password provided, encrypting message...");
            // We need to import the crypto library inside the worker.
            self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');
            finalMessage = CryptoJS.AES.encrypt(message, password).toString();
            log("Message encrypted.");
        }

        const img = await createImageBitmap(await (await fetch(imageDataUrl)).blob());
        
        const canvas = new OffscreenCanvas(img.width, img.height);
        const ctx = canvas.getContext('2d');

        if (!ctx) {
            throw new Error('Could not get OffscreenCanvas context.');
        }

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        log("Encoding message into image data...");
        const encodedImageData = encodeMessageInImageData(imageData, finalMessage);
        ctx.putImageData(encodedImageData, 0, 0);

        log("Converting canvas to PNG blob...");
        const blob = await canvas.convertToBlob({ type: 'image/png' });

        log("Encoding complete, posting result back to main thread.");
        self.postMessage({ encodedBlob: blob });

    } catch (error) {
        log("An error occurred:", error);
        self.postMessage({ error: error.message || 'An unknown error occurred' });
    }
};

log("Worker initialized.");
