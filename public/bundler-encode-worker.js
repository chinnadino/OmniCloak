
const MARKER = "@@OMNICLOAK_BUNDLE@@";

const textToBinary = (str) => {
    return str.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};

const writeBit = (data, bitOffset, bit) => {
    const pixelIndex = Math.floor(bitOffset / 3);
    const bitIndex = bitOffset % 3;
    
    const dataIndex = pixelIndex * 4 + bitIndex;

    if (dataIndex >= data.length) {
        throw new Error("Message too long for image capacity.");
    }
    
    // Clear the LSB and then set it
    data[dataIndex] = (data[dataIndex] & 0xFE) | parseInt(bit, 2);
};

self.onmessage = (e) => {
    const { imageData, secretFileBuffer, secretFileName, secretFileType } = e.data;
    const { data } = imageData;

    const secretFileBytes = new Uint8Array(secretFileBuffer);
    
    try {
        const safeFileName = unescape(encodeURIComponent(secretFileName));
        const markerBin = textToBinary(MARKER);
        const fileNameBin = textToBinary(safeFileName);
        const fileTypeBin = textToBinary(secretFileType);
        const fileSizeBin = secretFileBytes.length.toString(2).padStart(32, '0'); // 32 bits for file size
        const fileNameLengthBin = safeFileName.length.toString(2).padStart(16, '0'); // 16 bits for name length
        const fileTypeLengthBin = secretFileType.length.toString(2).padStart(16, '0'); // 16 bits for type length

        let secretFileBin = '';
        for (let i = 0; i < secretFileBytes.length; i++) {
            secretFileBin += secretFileBytes[i].toString(2).padStart(8, '0');
        }

        const totalBinString = markerBin + fileNameLengthBin + fileNameBin + fileTypeLengthBin + fileTypeBin + fileSizeBin + secretFileBin;

        if (totalBinString.length > data.length * 3) {
            throw new Error("Secret file is too large for the cover image.");
        }

        let bitOffset = 0;
        for (let i = 0; i < totalBinString.length; i++) {
            writeBit(data, bitOffset, totalBinString[i]);
            bitOffset++;
        }

        // Write a terminator for safety, although length-prefixing makes it optional
        // This is a simple 8-bit terminator (null character)
        const terminator = "00000000";
        for (let i = 0; i < terminator.length; i++) {
            writeBit(data, bitOffset, terminator[i]);
            bitOffset++;
        }

        postMessage({ encodedImageData: imageData }, [imageData.data.buffer]);
    } catch (error) {
        postMessage({ error: error.message });
    }
};

    