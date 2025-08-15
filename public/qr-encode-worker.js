// This worker is a simplified version of the main image-encode-worker,
// as it doesn't need to handle passwords for this tool's specific use case.

const textToBinary = (text) => {
  return text
    .split("")
    .map((char) => char.charCodeAt(0).toString(2).padStart(8, "0"))
    .join("");
};

const embedPayload = (imageData, payloadBinary) => {
    const data = imageData.data;
    const requiredPixels = Math.ceil(payloadBinary.length / 3);

    if (requiredPixels > data.length / 4) {
        throw new Error("Message too long for this image.");
    }

    for (let i = 0; i < payloadBinary.length; i++) {
        const pixelIndex = i * 4;
        const bit = parseInt(payloadBinary[i], 2);
        
        // Embed in the LSB of R, G, or B channels
        const channel = i % 3; // 0 for R, 1 for G, 2 for B
        
        data[pixelIndex + channel] = (data[pixelIndex + channel] & 0b11111110) | bit;
    }
    return imageData;
};


self.onmessage = (event) => {
    try {
        const { imageData, message } = event.data;
        
        const marker = "::QRCLOAK::";
        const messageBinary = textToBinary(message);
        const payloadBinary = textToBinary(marker) + messageBinary;

        const encodedImageData = embedPayload(imageData, payloadBinary);
        
        self.postMessage({ encodedImageData }, [encodedImageData.data.buffer]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
