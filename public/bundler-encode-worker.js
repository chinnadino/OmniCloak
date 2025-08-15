// public/bundler-encode-worker.js

const MARKER = '::STEGABUNDLE::';

const textEncoder = new TextEncoder();
const markerBytes = textEncoder.encode(MARKER);

self.onmessage = (event) => {
    try {
        const { imageData, secretFileBuffer, secretFileName, secretFileType } = event.data;

        // 1. Create headers
        const fileNameBytes = textEncoder.encode(secretFileName);
        const fileTypeBytes = textEncoder.encode(secretFileType);

        // Header format:
        // 4 bytes for file name length
        // 4 bytes for file type length
        // 4 bytes for secret file size
        // N bytes for file name
        // M bytes for file type
        const headerSize = 4 + 4 + 4 + fileNameBytes.length + fileTypeBytes.length;
        const totalPayloadSize = markerBytes.length + headerSize + secretFileBuffer.byteLength;

        const maxCapacity = Math.floor((imageData.width * imageData.height * 3) / 8);
        if (totalPayloadSize > maxCapacity) {
            throw new Error(`Secret file is too large for this image. Maximum size: ${((maxCapacity - headerSize) / 1024 / 1024).toFixed(2)} MB.`);
        }

        // 2. Create the full payload buffer
        const payload = new Uint8Array(totalPayloadSize);
        let offset = 0;

        payload.set(markerBytes, offset);
        offset += markerBytes.length;

        const dataView = new DataView(payload.buffer);
        dataView.setUint32(offset, fileNameBytes.length, false);
        offset += 4;
        dataView.setUint32(offset, fileTypeBytes.length, false);
        offset += 4;
        dataView.setUint32(offset, secretFileBuffer.byteLength, false);
        offset += 4;

        payload.set(fileNameBytes, offset);
        offset += fileNameBytes.length;

        payload.set(fileTypeBytes, offset);
        offset += fileTypeBytes.length;

        payload.set(new Uint8Array(secretFileBuffer), offset);

        // 3. Embed the payload into the image data
        embedPayload(imageData.data, payload);

        self.postMessage({ encodedImageData: imageData }, [imageData.data.buffer]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};

function embedPayload(pixelData, payload) {
    let bitIndex = 0;
    
    // Correctly iterate through payload bytes and then bits (MSB to LSB)
    for (let i = 0; i < payload.length; i++) {
        const byte = payload[i];
        for (let j = 7; j >= 0; j--) {
            if (bitIndex >= pixelData.length * 4) { // Should not happen with size check, but for safety
                throw new Error("Payload too large for image data buffer.");
            }
            
            const bit = (byte >> j) & 1;
            
            // Find the next available color channel (alpha is skipped)
            let pixelComponent = bitIndex;
            while ((pixelComponent + 1) % 4 === 0) {
                 pixelComponent++;
            }

            // Modify the LSB of the color channel
            pixelData[pixelComponent] = (pixelData[pixelComponent] & 0xFE) | bit;
            bitIndex = pixelComponent + 1;
        }
    }
}
