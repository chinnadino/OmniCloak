// dual-layer-encode-worker.js

// --- HELPER FUNCTIONS ---

// Function to convert text to its binary representation
const textToBinary = (text) => {
    return text.split('').map(char =>
        char.charCodeAt(0).toString(2).padStart(8, '0')
    ).join('');
};


// --- CORE ENCODING LOGIC ---

// Sets a single bit in a color component
const setBit = (number, bitPosition, value) => {
    if (value === 0) {
        return number & ~(1 << bitPosition); // Clears the bit
    } else {
        return number | (1 << bitPosition);  // Sets the bit
    }
};

// Encodes a single message layer into the image data
const encodeMessage = (imageData, message, password, marker) => {
    const data = imageData.data;
    const markerBinary = textToBinary(marker);
    const passwordBinary = textToBinary(password || "");
    const passwordLengthBinary = passwordBinary.length.toString(2).padStart(16, '0');
    const messageBinary = textToBinary(message);
    const messageLengthBinary = message.length.toString(2).padStart(32, '0');

    const totalBits = markerBinary.length + passwordLengthBinary.length + passwordBinary.length + messageLengthBinary.length + messageBinary.length;
    if (totalBits > data.length) { // Each pixel can hold 3 bits (in R,G,B), Alpha is ignored for simplicity
        throw new Error("Message is too long for this image.");
    }
    
    const fullBinaryPayload = markerBinary + passwordLengthBinary + passwordBinary + messageLengthBinary + messageBinary;

    let bitIndex = 0;
    for(const bit of fullBinaryPayload) {
        const dataIndex = bitIndex; // Each bit goes into a new color component
        const pixelIndex = Math.floor(dataIndex / 4); // Find the pixel
        const componentIndex = dataIndex % 4; // Find the color component (R,G,B,A)
        
        // Skip the alpha channel for encoding
        if (componentIndex === 3) {
            bitIndex++; // Move to the next component (R of the next pixel)
        }
        
        const currentDataIndex = bitIndex;
        data[currentDataIndex] = setBit(data[currentDataIndex], 0, parseInt(bit, 10));
        bitIndex++;
    }
    
    return imageData;
};

// --- WEB WORKER ---

self.onmessage = function (e) {
    try {
        const { imageData, decoyMessage, secretMessage, decoyPassword, secretPassword } = e.data;

        // Layer 1: Encode the decoy message
        const decoyImageData = encodeMessage(imageData, decoyMessage, decoyPassword, '[DECOY_MSG]');
        
        // Layer 2: Encode the secret message into the result of the first encoding
        const finalImageData = encodeMessage(decoyImageData, secretMessage, secretPassword, '[SECRET_MSG]');

        self.postMessage({ encodedImageData: finalImageData }, [finalImageData.data.buffer]);
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};

    