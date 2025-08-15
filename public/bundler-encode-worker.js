// public/bundler-encode-worker.js

/**
 * Converts a UTF-8 string to a string of binary characters ('0' and '1').
 * @param {string} text - The text to convert.
 * @returns {string} The binary representation of the text.
 */
const textToBinary = (text) => {
    const encoder = new TextEncoder();
    const encoded = encoder.encode(text);
    let binary = '';
    for (const byte of encoded) {
        binary += byte.toString(2).padStart(8, '0');
    }
    return binary;
};


self.onmessage = (event) => {
    const { imageData, secretFileBuffer, secretFileName, secretFileType } = event.data;
    const { data } = imageData;

    const secretFileSize = secretFileBuffer.byteLength;
    const secretFileBytes = new Uint8Array(secretFileBuffer);

    const header = `[F_START]${secretFileName}|${secretFileType}|${secretFileSize}[F_END]`;
    const binaryHeader = textToBinary(header);

    const requiredCapacity = (binaryHeader.length + (secretFileSize * 8));

    if (requiredCapacity > data.length * 3 / 8 * 8) {
         postMessage({ error: "Cover image is not large enough to hold the secret file." });
         return;
    }
    
    let bitIndex = 0;

    const embed = (binaryPayload) => {
         for (let i = 0; i < binaryPayload.length; i++) {
            const pixelIndex = Math.floor(bitIndex / 3);
            const channelIndex = bitIndex % 3;
            const dataIndex = pixelIndex * 4 + channelIndex;

            if (dataIndex >= data.length) {
                // This should not happen due to the capacity check, but as a safeguard.
                throw new Error("Payload too large for image (unexpected).");
            }
            
            // Clear the LSB and then set it to the payload bit
            data[dataIndex] = (data[dataIndex] & 0xFE) | parseInt(binaryPayload[i], 2);
            bitIndex++;
        }
    }

    try {
        // 1. Embed the header
        embed(binaryHeader);

        // 2. Embed the file content byte by byte
        for(let i = 0; i < secretFileBytes.length; i++) {
            const byte = secretFileBytes[i];
            const binaryByte = byte.toString(2).padStart(8, '0');
            embed(binaryByte);
        }
        
        postMessage({ encodedImageData: imageData }, [imageData.data.buffer]);

    } catch (e) {
        postMessage({ error: e.message || "An unknown error occurred during encoding." });
    }
};
