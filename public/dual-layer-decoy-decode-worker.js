
/**
 * @fileoverview Decodes a simple, unencrypted message from the LSBs of an image.
 * This worker specifically looks for the [DECOY_MSG] marker.
 */

// Helper function to convert a binary string to a text string
function binaryToText(binary) {
    let text = '';
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        text += String.fromCharCode(parseInt(byte, 2));
    }
    return text;
}

self.onmessage = function (e) {
    const { imageData } = e.data;
    const { data } = imageData; // data is a Uint8ClampedArray

    const DECOY_MARKER = '[DECOY_MSG]';
    const DECOY_MARKER_BINARY = DECOY_MARKER.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');
    const END_MARKER = '[END]';
    const END_MARKER_BINARY = END_MARKER.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');

    let binaryMessage = '';
    let bitIndex = 0;
    let foundMarker = false;

    for (let i = 0; i < data.length; i += 4) { // Iterate through pixels (RGBA)
        for (let j = 0; j < 3; j++) { // Iterate through R, G, B components
            if (bitIndex >= DECOY_MARKER_BINARY.length && !foundMarker) {
                 // Check if we've found the marker
                if (binaryMessage.endsWith(DECOY_MARKER_BINARY)) {
                    foundMarker = true;
                    binaryMessage = ''; // Clear the buffer to start fresh for the message
                    continue; // Skip to next bit
                }
            }

            const bit = data[i + j] & 1; // Extract the LSB
            binaryMessage += bit;
            bitIndex++;

             if (foundMarker) {
                // Check for end marker
                if (binaryMessage.endsWith(END_MARKER_BINARY)) {
                    // We found the end, post the message and terminate
                    const finalMessage = binaryToText(binaryMessage.slice(0, -END_MARKER_BINARY.length));
                    self.postMessage({ message: finalMessage });
                    return; // Done
                }
            }
        }
    }

    // If we get here, the message or marker was not found
    self.postMessage({ error: 'No decoy message found in the image.' });
};
