// public/zerowidth-decode-worker.js

// --- Zero-Width Character Steganography ---
const ZERO_WIDTH_JOINER = '\u200D';
const ZERO_WIDTH_NON_JOINER = '\u200C';
const ZERO_WIDTH_SPACE = '\u200B';

// Binary to text
function binaryToText(binary) {
  return binary
    .split(' ')
    .map((bin) => String.fromCharCode(parseInt(bin, 2)))
    .join('');
}

// Zero-width to binary
function zeroWidthToBinary(str) {
    // This regex looks for any of the three zero-width characters.
    const binary = str.split('').map(char => {
        if (char === ZERO_WIDTH_JOINER) {
            return '1';
        } else if (char === ZERO_WIDTH_NON_JOINER) {
            return '0';
        } else if (char === ZERO_WIDTH_SPACE) {
            return ' '; // Word separator
        }
        return ''; // Ignore other characters
    }).join('');

    return binary;
}


self.onmessage = (event) => {
    try {
        const { text } = event.data;
        if (!text) {
            throw new Error("No text provided for decoding.");
        }

        const binaryMessage = zeroWidthToBinary(text);
        
        if (!binaryMessage || binaryMessage.trim() === '') {
             // It's not an error to find no message, just means there isn't one.
            self.postMessage({ result: null });
            return;
        }

        const decodedMessage = binaryToText(binaryMessage);

        self.postMessage({ result: decodedMessage });

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
