// public/bundler-decode-worker.js

const MARKER = '::STEGABUNDLE::';
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();
const markerBytes = textEncoder.encode(MARKER);


self.onmessage = (event) => {
    try {
        const { imageData } = event.data;
        const data = imageData.data;
        
        let bitIndex = 0;
        let currentByte = 0;
        let bitsRead = 0;
        let markerFound = false;
        let extractedBytes = [];
        let markerIdx = 0;
        
        // --- Find the Marker ---
        for (let i = 0; i < data.length; i++) {
            if ((i + 1) % 4 === 0) continue; // Skip alpha channel

            const bit = data[i] & 1;
            currentByte = (currentByte << 1) | bit;
            bitsRead++;

            if (bitsRead === 8) {
                if (currentByte === markerBytes[markerIdx]) {
                    markerIdx++;
                    if (markerIdx === markerBytes.length) {
                        markerFound = true;
                        bitIndex = i + 1;
                        break;
                    }
                } else {
                    markerIdx = 0; // Reset if sequence breaks
                    // Important: Check if the current byte could be the start of a new marker sequence
                    if (currentByte === markerBytes[0]) {
                        markerIdx = 1;
                    }
                }
                bitsRead = 0;
                currentByte = 0;
            }
        }

        if (!markerFound) {
            throw new Error("No hidden file found in this image.");
        }

        // --- Extract Header and File Data ---
        // Helper to extract a specific number of bytes
        const extractBytes = (numBytes) => {
            const bytes = new Uint8Array(numBytes);
            let byteIndex = 0;
            let currentByte = 0;
            let bitsRead = 0;

            while (byteIndex < numBytes && bitIndex < data.length) {
                if ((bitIndex + 1) % 4 !== 0) { // Skip alpha
                    const bit = data[bitIndex] & 1;
                    currentByte = (currentByte << 1) | bit;
                    bitsRead++;

                    if (bitsRead === 8) {
                        bytes[byteIndex] = currentByte;
                        byteIndex++;
                        bitsRead = 0;
                        currentByte = 0;
                    }
                }
                bitIndex++;
            }
            if (byteIndex < numBytes) throw new Error("Image ended prematurely while reading data.");
            return bytes.buffer;
        };

        const nameLengthBuffer = extractBytes(4);
        const typeLengthBuffer = extractBytes(4);
        const fileSizeBuffer = extractBytes(4);

        const dataView = new DataView(nameLengthBuffer);
        const nameLength = dataView.getUint32(0, false);
        const typeLength = new DataView(typeLengthBuffer).getUint32(0, false);
        const secretFileSize = new DataView(fileSizeBuffer).getUint32(0, false);
        
        const secretFileNameBytes = extractBytes(nameLength);
        const secretFileTypeBytes = extractBytes(typeLength);
        const secretFileBuffer = extractBytes(secretFileSize);

        const secretFileName = textDecoder.decode(secretFileNameBytes);
        const secretFileType = textDecoder.decode(secretFileTypeBytes);

        self.postMessage({ secretFileBuffer, secretFileName, secretFileType }, [secretFileBuffer]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
