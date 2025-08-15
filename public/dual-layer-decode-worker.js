// A dedicated worker for decoding the SECRET, ENCRYPTED message from an image.

// Helper function to convert a binary string back to a text string
const binaryToText = (binary) => {
    if (!binary) return "";
    return binary.split(' ').map(bin => String.fromCharCode(parseInt(bin, 2))).join('');
};

// Helper function to convert a text string to a binary string
const textToBinary = (text) => {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
};


// Main decode function
const decodeMessage = (imageData, password) => {
    const data = imageData.data;
    const passwordBinary = password ? textToBinary(password) : "";
    const endOfMessageMarker = "0011110000111101"; // LSB of '[EOM]'

    let binaryMessage = "";
    let i = 0;

    // If there's a password, find the start of the message using the password as a key
    if (passwordBinary) {
        let passwordIndex = 0;
        while (i < data.length) {
            const lsb = data[i] & 1;
            if (lsb === parseInt(passwordBinary[passwordIndex], 2)) {
                passwordIndex++;
                if (passwordIndex === passwordBinary.length) {
                    i++; // Move past the password bits
                    break;
                }
            } else {
                passwordIndex = 0;
            }
            i++;
        }
        if (passwordIndex !== passwordBinary.length) {
            throw new Error("Encrypted message start not found. The password may be incorrect.");
        }
    }


    while (i < data.length) {
        // Extract the LSB from each color channel (R, G, B)
        for (let j = 0; j < 3; j++) {
            const pixelIndex = i + j;
            if (pixelIndex < data.length) {
                binaryMessage += data[pixelIndex] & 1;

                // Check for the End of Message marker
                if (binaryMessage.endsWith(endOfMessageMarker)) {
                    // Remove the marker from the binary string
                    binaryMessage = binaryMessage.slice(0, -endOfMessageMarker.length);
                    
                    // The actual message is stored in 8-bit chunks (bytes)
                    let messageBytes = [];
                    for (let k = 0; k < binaryMessage.length; k += 8) {
                        messageBytes.push(binaryMessage.slice(k, k + 8));
                    }
                    
                    // We only need the full bytes, discard any partial byte at the end
                    if (messageBytes[messageBytes.length -1].length !== 8) {
                        messageBytes.pop();
                    }

                    const finalMessage = messageBytes.map(byte => String.fromCharCode(parseInt(byte, 2))).join('');
                    
                    return finalMessage;
                }
            }
        }
        i += 4; // Move to the next pixel (RGBA)
    }

    throw new Error("No secret message found.");
};


self.onmessage = (event) => {
    const { imageData, password } = event.data;
    try {
        const message = decodeMessage(imageData, password);
        self.postMessage({ message });
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
