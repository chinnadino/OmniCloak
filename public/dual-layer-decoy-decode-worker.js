// dual-layer-decoy-decode-worker.js

const DECOY_MARKER = '[DECOY_MSG]';

// Corrected: No spaces, correct chunking
const binaryToText = (binary) => {
    let text = '';
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        if (byte.length === 8) {
            text += String.fromCharCode(parseInt(byte, 2));
        }
    }
    return text;
};

const decodeMessageFromImageData = (imageData) => {
    const data = imageData.data;
    let binaryMessage = '';
    let foundMarker = false;
    let markerBinary = '';

    // Convert marker to binary string
    for (let i = 0; i < DECOY_MARKER.length; i++) {
        markerBinary += DECOY_MARKER[i].charCodeAt(0).toString(2).padStart(8, '0');
    }

    let markerIndex = 0;
    let lengthBinary = '';
    let messageLength = 0;

    for (let i = 0; i < data.length; i += 4) {
        // Extract LSB from R, G, B channels
        const r = data[i].toString(2).slice(-1);
        const g = data[i + 1].toString(2).slice(-1);
        const b = data[i + 2].toString(2).slice(-1);

        if (!foundMarker) {
            // Trying to find the marker
            if (r === markerBinary[markerIndex]) markerIndex++; else markerIndex = 0;
            if (g === markerBinary[markerIndex]) markerIndex++; else markerIndex = 0;
            if (b === markerBinary[markerIndex]) markerIndex++; else markerIndex = 0;
            
            if (markerIndex === markerBinary.length) {
                foundMarker = true;
            }
        } else if (lengthBinary.length < 32) {
            // Reading message length (32 bits)
            lengthBinary += r + g + b;
        } else {
            if (messageLength === 0) {
                 // We have the full length, parse it
                messageLength = parseInt(lengthBinary.substring(0, 32), 2);
                if (isNaN(messageLength) || messageLength <= 0) {
                    throw new Error('Invalid message length detected.');
                }
            }
            
            if (binaryMessage.length < messageLength) {
                binaryMessage += r + g + b;
            } else {
                // We have the full message, break out
                break;
            }
        }
    }

    if (!foundMarker) {
        throw new Error('Decoy message marker not found.');
    }
    
    if (binaryMessage.length < messageLength) {
        throw new Error('Incomplete decoy message found.');
    }

    // Trim binary message to the exact length
    binaryMessage = binaryMessage.substring(0, messageLength);

    return binaryToText(binaryMessage);
};


self.onmessage = (event) => {
    try {
        const { imageData } = event.data;
        const message = decodeMessageFromImageData(imageData);
        self.postMessage({ message });
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
