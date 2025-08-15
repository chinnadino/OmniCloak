
/**
 * @fileoverview Encodes a simple, unencrypted message into the LSBs of an image.
 * It embeds the message with a [DECOY_MSG] marker.
 */

// Helper to convert text to a binary string
function textToBinary(text) {
    return text.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');
}

self.onmessage = function (e) {
    const { imageData, message } = e.data;
    const { data } = imageData; // data is a Uint8ClampedArray

    const DECOY_MARKER = '[DECOY_MSG]';
    const END_MARKER = '[END]';
    const fullMessage = DECOY_MARKER + message + END_MARKER;
    const binaryMessage = textToBinary(fullMessage);

    if (binaryMessage.length > data.length * 3 / 4) {
        self.postMessage({ error: 'Decoy message is too long for this image.' });
        return;
    }

    let bitIndex = 0;
    for (let i = 0; i < data.length; i += 4) { // Iterate through pixels (RGBA)
        for (let j = 0; j < 3; j++) { // Iterate through R, G, B components
            if (bitIndex < binaryMessage.length) {
                const bit = parseInt(binaryMessage[bitIndex], 2);
                data[i + j] = (data[i + j] & 0xFE) | bit; // Set the LSB
                bitIndex++;
            } else {
                // Once message is written, we are done with this pixel component
                break;
            }
        }
        if (bitIndex >= binaryMessage.length) {
            // Once message is written, we are done with the whole image
            break;
        }
    }
    
    // The `imageData` object is modified in place, so we can return it.
    self.postMessage({ imageData }, [imageData.data.buffer]);
};
