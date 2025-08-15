
// A simple steganography worker for hiding a decoy (unencrypted) message.

// Converts a string to its binary representation
function textToBinary(text) {
    return text.split('').map(char => {
        return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
}

// Embeds a message into the image data
function encodeMessage(imageData, message) {
    const data = imageData.data;
    // The marker indicates the start of the hidden message
    const marker = "[DECOY_MSG]";
    const binaryMessage = textToBinary(marker + message);
    
    if (binaryMessage.length > data.length * 3 / 8) {
        throw new Error("Message too long for this image.");
    }

    let dataIndex = 0;
    for (let i = 0; i < binaryMessage.length; i++) {
        const bit = parseInt(binaryMessage[i], 10);

        // We only use the RGB channels, alpha (A) is skipped
        if ((dataIndex + 1) % 4 !== 0) {
            // Modify the least significant bit (LSB) of the color channel
            data[dataIndex] = (data[dataIndex] & 0xFE) | bit;
            dataIndex++;
        } else {
             // Skip the alpha channel
            dataIndex++;
            i--; // Decrement i to re-process the current bit in the next channel
        }
    }
    return imageData;
}


self.onmessage = function (event) {
    try {
        const { imageData, message } = event.data;
        if (!imageData || !message) {
            throw new Error("Missing imageData or message.");
        }
        
        const encodedImageData = encodeMessage(imageData, message);
        
        // Post the modified image data back to the main thread
        self.postMessage({ imageData: encodedImageData }, [encodedImageData.data.buffer]);
    } catch (e) {
        // If an error occurs, post an error message back
        self.postMessage({ error: e.message });
    }
};
