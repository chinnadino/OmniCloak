// dual-layer-decode-worker.js

// --- HELPER FUNCTIONS ---

// Function to convert a binary string to a text string
const binaryToText = (binary) => {
    try {
        if (!/^[01]+$/.test(binary)) {
            // This can happen if we start reading from a pixel that wasn't part of our message
            return ""; 
        }
        return decodeURIComponent(
            binary.replace(/\s/g, '').match(/.{1,8}/g).map(byte =>
                String.fromCharCode(parseInt(byte, 2))
            ).join('')
        );
    } catch (e) {
        // This can happen with invalid binary sequences, especially when a wrong password is used
        console.error("Error decoding binary to text:", e);
        return ""; // Return empty string on error
    }
};

// Function to convert text to its binary representation
const textToBinary = (text) => {
    return text.split('').map(char =>
        char.charCodeAt(0).toString(2).padStart(8, '0')
    ).join('');
};

// --- CORE DECODING LOGIC ---

// Extracts a single bit from a color component
const getBit = (number, bitPosition) => (number >> bitPosition) & 1;

// Decodes a full message from the image data
const decodeMessage = (imageData, password, marker) => {
    const data = imageData.data;
    const markerBinary = textToBinary(marker);
    const passwordBinary = textToBinary(password || "");
    const passwordLengthBinary = passwordBinary.length.toString(2).padStart(16, '0');

    let binary = "";
    let bitIndex = 0;
    
    // 1. Read the marker
    for (let i = 0; i < markerBinary.length; i++) {
        const pixelIndex = i * 4;
        binary += getBit(data[pixelIndex], 0);
    }
    if (binary !== markerBinary) {
        throw new Error(`Could not find the ${marker} marker. This might not be a valid image or the data is corrupted.`);
    }

    // 2. Read password length
    binary = "";
    for (let i = 0; i < 16; i++) {
        const pixelIndex = (markerBinary.length + i) * 4;
        binary += getBit(data[pixelIndex], 0);
    }
    const storedPasswordLength = parseInt(binary, 2);

    // 3. Read password and verify
    binary = "";
    for (let i = 0; i < storedPasswordLength; i++) {
        const pixelIndex = (markerBinary.length + 16 + i) * 4;
        binary += getBit(data[pixelIndex], 0);
    }

    if (binary !== passwordBinary) {
        throw new Error("Incorrect password provided.");
    }

    // 4. Read message length
    let msgLengthBinary = "";
    const msgLengthStartPixel = (markerBinary.length + 16 + storedPasswordLength);
    for (let i = 0; i < 32; i++) {
        const pixelIndex = (msgLengthStartPixel + i) * 4;
        msgLengthBinary += getBit(data[pixelIndex], 0);
    }
    const messageLength = parseInt(msgLengthBinary, 2);
    
    if (isNaN(messageLength) || messageLength > (data.length / 4)) {
        throw new Error("Failed to read a valid message length. The data may be corrupted.");
    }
    
    // 5. Read the message itself
    let messageBinary = "";
    const msgStartPixel = msgLengthStartPixel + 32;
    for (let i = 0; i < messageLength * 8; i++) { // messageLength is in bytes, so * 8 for bits
        const dataIndex = (msgStartPixel * 4) + i;
        const component = data[dataIndex - (dataIndex % 4) + (i % 4)];
        messageBinary += getBit(component, 0);
    }
    
    return binaryToText(messageBinary);
};

// --- WEB WORKER ---

self.onmessage = function (e) {
    try {
        const { imageData, password, level } = e.data;
        const marker = level === 'decoy' ? '[DECOY_MSG]' : '[SECRET_MSG]';
        
        const message = decodeMessage(imageData, password, marker);

        self.postMessage({ level, message });
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};

    