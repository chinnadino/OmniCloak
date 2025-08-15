const binaryToText = (binary) => {
    const chars = [];
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        if (byte.length === 8) {
            chars.push(String.fromCharCode(parseInt(byte, 2)));
        }
    }
    return chars.join("");
};


const extractPayload = (imageData) => {
    const data = imageData.data;
    let binaryMessage = "";
    
    // Extract up to a reasonable length to find the marker
    // Marker is 11 chars * 8 bits/char = 88 bits long. We'll check a bit more.
    const maxBitsToExtract = 100 * 8; // 100 chars

    for (let i = 0; i < maxBitsToExtract; i++) {
         const pixelIndex = i * 4;
         if (pixelIndex >= data.length) break;

         const channel = i % 3;
         const lsb = data[pixelIndex + channel] & 1;
         binaryMessage += lsb;
    }

    const marker = "::QRCLOAK::";
    const markerBinary = textToBinary(marker);

    const markerIndex = binaryMessage.indexOf(markerBinary);

    if (markerIndex === -1) {
        throw new Error("No hidden message found in this QR code.");
    }
    
    // If we found the marker, now we extract the *rest* of the message
    let fullBinaryMessage = binaryMessage.substring(markerIndex + markerBinary.length);
    const startBit = maxBitsToExtract;

    for (let i = startBit; i < data.length / 4 * 3; i++) {
        const pixelIndex = i * 4;
        if (pixelIndex >= data.length) break;
        const channel = i % 3;
        const lsb = data[pixelIndex + channel] & 1;
        fullBinaryMessage += lsb;
    }

    return binaryToText(fullBinaryMessage);
};

self.onmessage = (event) => {
    try {
        const { imageData } = event.data;
        const message = extractPayload(imageData);
        self.postMessage({ message });
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
