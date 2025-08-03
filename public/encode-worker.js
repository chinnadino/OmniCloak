// public/encode-worker.js
self.onmessage = function (event) {
    const { imageData, message } = event.data;
    const data = imageData.data;
    const msg = message + '::EOM::';

    if (msg.length * 8 > data.length * 3 / 4) {
        self.postMessage({ error: 'Message is too long for this image.' });
        return;
    }

    let bitIndex = 0;
    for (let i = 0; i < msg.length; i++) {
        const charCode = msg.charCodeAt(i);
        for (let j = 0; j < 8; j++) {
            const bit = (charCode >> (7 - j)) & 1;
            
            // Correctly set the LSB
            data[bitIndex] = (data[bitIndex] & 0xFE) | bit;

            // Move to the next available color channel (skip alpha)
            if ((bitIndex + 1) % 4 === 3) {
                bitIndex += 2; // Skip alpha and move to next R
            } else {
                bitIndex++; // Move to next channel (G or B)
            }
        }
    }

    self.postMessage({ encodedImageData: imageData }, [imageData.data.buffer]);
};
