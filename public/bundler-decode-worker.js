
const MARKER = "@@OMNICLOAK_BUNDLE@@";

const textToBinary = (str) => {
    return str.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

const binaryToText = (bin) => {
    return bin.match(/.{1,8}/g).map(byte => {
        return String.fromCharCode(parseInt(byte, 2));
    }).join('');
};

const readNBits = (data, bitOffset, n) => {
    let bits = '';
    for (let i = 0; i < n; i++) {
        const pixelIndex = Math.floor((bitOffset + i) / 3);
        const bitIndex = (bitOffset + i) % 3;

        if (pixelIndex * 4 + bitIndex >= data.length) {
            throw new Error("Unexpected end of image data while reading bits.");
        }
        
        const channelValue = data[pixelIndex * 4 + bitIndex];
        bits += (channelValue & 1).toString();
    }
    return bits;
};


self.onmessage = (e) => {
    const { imageData } = e.data;
    const { data } = imageData;

    try {
        let bitOffset = 0;

        // 1. Read and verify marker
        const markerBin = readNBits(data, bitOffset, MARKER.length * 8);
        bitOffset += MARKER.length * 8;
        const decodedMarker = binaryToText(markerBin);
        if (decodedMarker !== MARKER) {
            throw new Error("This image does not contain a bundled file or is corrupted.");
        }

        // 2. Read file name length
        const fileNameLengthBin = readNBits(data, bitOffset, 16); // 16 bits for length
        bitOffset += 16;
        const fileNameLength = parseInt(fileNameLengthBin, 2);

        // 3. Read file name
        const fileNameBin = readNBits(data, bitOffset, fileNameLength * 8);
        bitOffset += fileNameLength * 8;
        const secretFileName = decodeURIComponent(escape(binaryToText(fileNameBin)));

        // 4. Read file type length
        const fileTypeLengthBin = readNBits(data, bitOffset, 16);
        bitOffset += 16;
        const fileTypeLength = parseInt(fileTypeLengthBin, 2);
        
        // 5. Read file type
        const fileTypeBin = readNBits(data, bitOffset, fileTypeLength * 8);
        bitOffset += fileTypeLength * 8;
        const secretFileType = binaryToText(fileTypeBin);

        // 6. Read file size
        const fileSizeBin = readNBits(data, bitOffset, 32); // 32 bits for size
        bitOffset += 32;
        const secretFileSize = parseInt(fileSizeBin, 2);

        // 7. Read file data
        const secretFileBin = readNBits(data, bitOffset, secretFileSize * 8);
        const secretFileBytes = new Uint8Array(secretFileBin.match(/.{1,8}/g).map(byte => parseInt(byte, 2)));

        postMessage({
            secretFileBuffer: secretFileBytes.buffer,
            secretFileName,
            secretFileType
        }, [secretFileBytes.buffer]);

    } catch (error) {
        postMessage({ error: error.message });
    }
};

    