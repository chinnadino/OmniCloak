// public/zerowidth-encode-worker.js

// --- Zero-Width Character Steganography ---
const ZERO_WIDTH_JOINER = '\u200D'; // Represents '1'
const ZERO_WIDTH_NON_JOINER = '\u200C'; // Represents '0'
const ZERO_WIDTH_SPACE = '\u200B'; // Represents a space between binary representations of characters

// Text to binary
function textToBinary(text) {
  return text
    .split('')
    .map((char) => {
      const binary = char.charCodeAt(0).toString(2);
      // Pad with 0s to ensure 8 bits
      return '00000000'.slice(binary.length) + binary;
    })
    .join(' ');
}

// Binary to zero-width
function binaryToZeroWidth(binary) {
  return binary
    .split('')
    .map((binaryNum) => {
      const num = parseInt(binaryNum, 10);
      if (num === 1) {
        return ZERO_WIDTH_JOINER;
      }
      if (num === 0) {
        return ZERO_WIDTH_NON_JOINER;
      }
      return ZERO_WIDTH_SPACE; // Space character
    })
    .join('');
}


self.onmessage = (event) => {
    try {
        const { text, secret } = event.data;
        if (!text || !secret) {
            throw new Error("A base text and a secret message are required.");
        }

        // The maximum number of characters we can hide is roughly (text.length / 8)
        // We divide by 9 to be safe (8 bits + 1 space per character)
        if (secret.length > Math.floor(text.length / 9)) {
            throw new Error("The secret message is too long for the cover text. Please use a shorter secret or a longer text.");
        }

        const binarySecret = textToBinary(secret);
        const zeroWidthSecret = binaryToZeroWidth(binarySecret);

        // Embed the secret at the end of the text
        const result = text + zeroWidthSecret;

        self.postMessage({ result });

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
