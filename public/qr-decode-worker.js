// public/qr-decode-worker.js

self.onmessage = (e) => {
    try {
        const { imageData } = e.data;
        const binaryMessage = decode(imageData);
        if (!binaryMessage) {
            throw new Error("No hidden message found in this QR code.");
        }
        const message = binaryToText(binaryMessage);
        self.postMessage({ message });
    } catch (err) {
        self.postMessage({ error: err.message });
    }
};

const DELIMITER = "::STEGQR::";

// Function to convert text to a binary string (e.g., "a" -> "01100001")
function textToBinary(text) {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
}

const BINARY_DELIMITER = textToBinary(DELIMITER);

// Function to convert a binary string back to text
function binaryToText(binary) {
    const chars = [];
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        if (byte.length === 8) {
            chars.push(String.fromCharCode(parseInt(byte, 2)));
        }
    }
    return chars.join('');
}

function decode(imageData) {
    const { data } = imageData;
    let binaryMessage = "";
    
    for (let i = 0; i < data.length; i += 4) {
        // We only use the alpha channel for simplicity in QR codes
        // since the R, G, B values are often uniform (black or white)
        const lsb = data[i + 3] & 1;
        binaryMessage += lsb;

        // Check if the binary message ends with the delimiter
        if (binaryMessage.endsWith(BINARY_DELIMITER)) {
            // Return the message part *before* the delimiter
            return binaryMessage.substring(0, binaryMessage.length - BINARY_DELIMITER.length);
        }
    }

    // If loop finishes and no delimiter was found
    return null; 
}
