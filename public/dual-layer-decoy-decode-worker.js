// dual-layer-decoy-decode-worker.js

// --- Helper Functions ---
function binaryToText(binary) {
    // Ensure the binary string has a length that is a multiple of 8
    const paddedBinary = binary.padEnd(Math.ceil(binary.length / 8) * 8, '0');
    let text = '';
    for (let i = 0; i < paddedBinary.length; i += 8) {
        const byte = paddedBinary.substr(i, 8);
        const charCode = parseInt(byte, 2);
        // Ignore null characters that might result from padding
        if (charCode !== 0) {
            text += String.fromCharCode(charCode);
        }
    }
    return text;
}


function decodeMessage(imageData) {
    const data = imageData.data;
    let binaryString = "";

    for (let i = 0; i < data.length; i++) {
        if ((i + 1) % 4 !== 0) { // Skip alpha channel
            binaryString += (data[i] & 1).toString();
        }
    }
    
    const startMarker = "[DECOY_MSG]";
    const endMarker = "[END_DECOY_MSG]";

    const text_representation = binaryToText(binaryString);
    const startIndex = text_representation.indexOf(startMarker);

    if (startIndex === -1) {
        throw new Error("Decoy message marker not found.");
    }
    
    const endIndex = text_representation.indexOf(endMarker, startIndex);
    if (endIndex === -1) {
        throw new Error("Decoy message terminator not found.");
    }

    const message = text_representation.substring(startIndex + startMarker.length, endIndex);

    return message;
}


self.onmessage = function(e) {
    try {
        const { imageData } = e.data;
        const message = decodeMessage(imageData);
        self.postMessage({ message });
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
