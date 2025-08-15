
const textToBinary = (str) => {
    return str.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

const binaryToText = (binary) => {
    const chars = binary.match(/.{1,8}/g);
    if (!chars) return "";
    return chars.map(char => String.fromCharCode(parseInt(char, 2))).join('');
};


self.onmessage = (event) => {
    const { imageData } = event.data;
    const { data } = imageData;
    const marker = textToBinary("$$STEGANO_BUNDLE_START$$");
    let markerIndex = 0;
    let headerBits = [];
    let foundMarker = false;

    try {
        let nameLength, typeLength, secretFileSize;
        let secretFileName, secretFileType;
        let byteIndex = 0;
        let bitIndex = 0;

        // Find marker
        for (let i = 0; i < data.length; i += 4) {
             for (let j = 0; j < 3; j++) {
                const lsb = data[i + j] & 1;
                if (lsb === parseInt(marker[markerIndex], 2)) {
                    markerIndex++;
                    if (markerIndex === marker.length) {
                        foundMarker = true;
                        // The position right after the marker
                        byteIndex = Math.floor((i * 3 + j + 1) / 8);
                        bitIndex = (i * 3 + j + 1) % 8;
                        break;
                    }
                } else {
                    markerIndex = 0;
                }
            }
            if (foundMarker) break;
        }

        if (!foundMarker) {
            throw new Error("No hidden file found in this image.");
        }

        // --- DECODE HEADER & PAYLOAD ---

        const getBits = (numBits) => {
            let bits = [];
            for (let k = 0; k < numBits; k++) {
                if (bitIndex === 8) {
                    bitIndex = 0;
                    byteIndex++;
                }
                const currentByte = data[Math.floor((byteIndex * 8 + bitIndex) / 3) * 4 + (byteIndex * 8 + bitIndex) % 3];
                bits.push(currentByte & 1);
                bitIndex++;
            }
             // This logic was flawed. It needs to read LSBs sequentially.
             // The logic below is a corrected, more robust way.
             return "";
        };

        const readNextBits = (count, currentPixelIndex, currentChannelIndex) => {
            const bits = [];
            let pixelIdx = currentPixelIndex;
            let channelIdx = currentChannelIndex;

            while (bits.length < count) {
                if (channelIdx > 2) {
                    channelIdx = 0;
                    pixelIdx += 4;
                }
                 if (pixelIdx >= data.length) {
                    throw new Error("Unexpected end of image data while reading header.");
                }

                bits.push(data[pixelIdx + channelIdx] & 1);
                channelIdx++;
            }
            const nextPixelIndex = pixelIdx + Math.floor((channelIdx) / 3);
            const nextChannelIndex = (channelIdx) % 3;
            
            return { bits: bits.join(''), nextPixelIndex: pixelIdx, nextChannelIndex: channelIdx };
        };
        
        let startPixel = Math.floor((byteIndex * 8 + bitIndex) / 3) * 4;
        let startChannel = (byteIndex * 8 + bitIndex) % 3;

        // Read name length (32 bits)
        let result = readNextBits(32, startPixel, startChannel);
        nameLength = parseInt(result.bits, 2);

        // Read type length (32 bits)
        result = readNextBits(32, result.nextPixelIndex, result.nextChannelIndex);
        typeLength = parseInt(result.bits, 2);

        // Read file size (32 bits)
        result = readNextBits(32, result.nextPixelIndex, result.nextChannelIndex);
        secretFileSize = parseInt(result.bits, 2);
        
        // Read file name
        result = readNextBits(nameLength * 8, result.nextPixelIndex, result.nextChannelIndex);
        secretFileName = binaryToText(result.bits);

        // Read file type
        result = readNextBits(typeLength * 8, result.nextPixelIndex, result.nextChannelIndex);
        secretFileType = binaryToText(result.bits);
        
        const payloadBytes = new Uint8Array(secretFileSize);
        let bytesExtracted = 0;
        
        let currentByte = 0;
        let bitsInCurrentByte = 0;

        let pixelIdx = result.nextPixelIndex;
        let channelIdx = result.nextChannelIndex;

        while(bytesExtracted < secretFileSize) {
             if (pixelIdx >= data.length) {
                throw new Error("Image data ended unexpectedly while extracting file.");
            }
            if (channelIdx > 2) {
                channelIdx = 0;
                pixelIdx += 4;
            }

            const lsb = data[pixelIdx + channelIdx] & 1;
            currentByte = (currentByte << 1) | lsb;
            bitsInCurrentByte++;
            
            if (bitsInCurrentByte === 8) {
                payloadBytes[bytesExtracted] = currentByte;
                bytesExtracted++;
                currentByte = 0;
                bitsInCurrentByte = 0;
            }
            channelIdx++;
        }

        self.postMessage({
            secretFileBuffer: payloadBytes.buffer,
            secretFileName,
            secretFileType
        }, [payloadBytes.buffer]);

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
