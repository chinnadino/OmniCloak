
const MESSAGE_MARKER = "[STEG_FILE_BUNDLE]";
const MESSAGE_MARKER_BYTES = new TextEncoder().encode(MESSAGE_MARKER);

const textToBinary = (text) => {
    return text.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');
};

const encode = (current, bit) => {
    return (current & ~1) | bit;
};

self.onmessage = (e) => {
    try {
        const { imageData, secretFileBuffer, secretFileName, secretFileType } = e.data;
        const data = imageData.data;
        
        const header = JSON.stringify({ name: secretFileName, type: secretFileType });
        const headerBinary = textToBinary(header);
        const headerLengthBinary = headerBinary.length.toString(2).padStart(32, '0'); // 32 bits for header length

        const secretFileBytes = new Uint8Array(secretFileBuffer);
        let secretFileBinary = '';
        secretFileBytes.forEach(byte => {
            secretFileBinary += byte.toString(2).padStart(8, '0');
        });
        
        const totalLength = MESSAGE_MARKER_BYTES.length * 8 + headerLengthBinary.length + headerBinary.length + secretFileBinary.length;
        
        if (totalLength > data.length * 3 / 8) {
            throw new Error("Secret file is too large for this image.");
        }

        let bitIndex = 0;

        // 1. Embed marker
        for (let i = 0; i < MESSAGE_MARKER_BYTES.length; i++) {
            const byte = MESSAGE_MARKER_BYTES[i];
            for (let j = 0; j < 8; j++) {
                const bit = (byte >> (7 - j)) & 1;
                data[bitIndex] = encode(data[bitIndex], bit);
                bitIndex++;
            }
        }

        // 2. Embed header length
        for (let i = 0; i < headerLengthBinary.length; i++) {
            data[bitIndex] = encode(data[bitIndex], parseInt(headerLengthBinary[i], 2));
            bitIndex++;
        }
        
        // 3. Embed header
        for (let i = 0; i < headerBinary.length; i++) {
            data[bitIndex] = encode(data[bitIndex], parseInt(headerBinary[i], 2));
            bitIndex++;
        }

        // 4. Embed secret file
        for (let i = 0; i < secretFileBinary.length; i++) {
            data[bitIndex] = encode(data[bitIndex], parseInt(secretFileBinary[i], 2));
            bitIndex++;
        }
        
        self.postMessage({ encodedImageData: imageData }, [imageData.data.buffer]);

    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
