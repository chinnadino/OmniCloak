
const MESSAGE_DELIMITER = "::EOF::";

// --- HELPERS ---
function textToBinary(text) {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
}

function binaryToText(binary) {
    let text = '';
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        if (byte.length === 8) {
            text += String.fromCharCode(parseInt(byte, 2));
        }
    }
    return text;
}


// --- MAIN WORKER LOGIC ---
self.onmessage = function (e) {
    try {
        const { imageData } = e.data;
        const { data } = imageData;

        let binaryMessage = '';
        let bit;
        const delimiterBinary = textToBinary(MESSAGE_DELIMITER);

        for (let i = 0; i < data.length; i += 4) {
             // R, G, B channels
            for (let j = 0; j < 3; j++) {
                bit = data[i + j] & 1; // Extract LSB
                binaryMessage += bit;

                // Check for delimiter every 8 bits
                if (binaryMessage.length >= delimiterBinary.length) {
                    const lastBits = binaryMessage.slice(-delimiterBinary.length);
                    if (lastBits === delimiterBinary) {
                        const extractedMessage = binaryToText(binaryMessage.slice(0, -delimiterBinary.length));
                        self.postMessage({ message: extractedMessage });
                        return;
                    }
                }
            }
            // Alpha channel (i + 3) is skipped
        }
        
        // If loop finishes and no delimiter found
        self.postMessage({ message: null });

    } catch (err) {
        self.postMessage({ error: err.message || "An unknown error occurred during decoding." });
    }
};

    