
/**
 * Zero-Width Character Steganography - Decoder Worker
 *
 * This worker takes a text and extracts a secret message hidden
 * with zero-width characters.
 */

// Define the zero-width characters used for encoding
const ZERO_WIDTH_JOINER = '\u200D'; // Represents a 1
const ZERO_WIDTH_NON_JOINER = '\u200C'; // Represents a 0

/**
 * Converts a binary string back to a regular string.
 * @param {string} binaryStr The input binary string.
 * @returns {string} The decoded string.
 */
function binaryToString(binaryStr) {
  let result = '';
  // Process the binary string in 8-bit chunks
  for (let i = 0; i < binaryStr.length; i += 8) {
    const byte = binaryStr.slice(i, i + 8);
    // Ensure we have a full byte before processing
    if (byte.length === 8) {
      result += String.fromCharCode(parseInt(byte, 2));
    }
  }
  return result;
}

/**
 * Extracts the secret message from a text.
 * @param {string} text The text containing the hidden message.
 * @returns {string | null} The extracted secret message, or null if none is found.
 */
function extract(text) {
  let binarySecret = '';
  for (const char of text) {
    if (char === ZERO_WIDTH_JOINER) {
      binarySecret += '1';
    } else if (char === ZERO_WIDTH_NON_JOINER) {
      binarySecret += '0';
    }
  }
  
  if (binarySecret.length === 0) {
    return null;
  }
  
  return binaryToString(binarySecret);
}


self.onmessage = function (e) {
  try {
    const { text } = e.data;
    if (!text) {
      throw new Error('Missing "text" in input data.');
    }
    const result = extract(text);
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
