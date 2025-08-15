
const DECOY_MSG_MARKER = "[DECOY_MSG]";
const END_MARKER = "[END]";

// Helper function to convert a binary string to its text representation
const binaryToText = (binary) => {
    const chars = [];
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        if (byte.length === 8) {
            chars.push(String.fromCharCode(parseInt(byte, 2)));
        }
    }
    return chars.join('');
};


const decodeDecoyMessage = ({ imageData }) => {
    const data = imageData.data;
    let binaryMessage = "";

    // Extract LSBs from the image data
    for (let i = 0; i < data.length; i++) {
        if ((i + 1) % 4 !== 0) { // Skip alpha channel
            binaryMessage += (data[i] & 1).toString();
        }
    }

    const decodedText = binaryToText(binaryMessage);

    // Find the start marker
    const startIndex = decodedText.indexOf(DECOY_MSG_MARKER);
    if (startIndex === -1) {
        throw new Error("Decoy message marker not found.");
    }
    
    // Find the end marker
    const endIndex = decodedText.indexOf(END_MARKER, startIndex);
    if (endIndex === -1) {
        throw new Error("Decoy message end marker not found.");
    }

    // Extract the message between markers
    const message = decodedText.substring(startIndex + DECOY_MSG_MARKER.length, endIndex);
    
    return message;
};


self.onmessage = (event) => {
    try {
        const { imageData } = event.data;
        const message = decodeDecoyMessage({ imageData });
        self.postMessage({ message });
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
