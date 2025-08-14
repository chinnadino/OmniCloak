
/**
 * Zero-Width Character Steganography - Encoder Worker
 *
 * This worker takes a cover text and a secret message, and embeds the secret
 * into the cover text using zero-width characters.
 */

// Define the zero-width characters used for encoding
const ZERO_WIDTH_JOINER = '\u200D'; // Represents a 1
const ZERO_WIDTH_NON_JOINER = '\u200C'; // Represents a 0

/**
 * Converts a string to its binary representation.
 * @param {string} str The input string.
 * @returns {string} The binary representation of the string.
 */
function stringToBinary(str) {
  return str
    .split('')
    .map((char) => {
      const binary = char.charCodeAt(0).toString(2);
      // Pad with leading zeros to make each char 8 bits
      return '0'.repeat(8 - binary.length) + binary;
    })
    .join('');
}

/**
 * Embeds the secret message into the cover text.
 * @param {string} text The cover text.
 * @param {string} secret The secret message.
 * @returns {string} The cover text with the secret message embedded.
 */
function embed(text, secret) {
  const binarySecret = stringToBinary(secret);
  let result = '';
  const secretLength = binarySecret.length;
  const textLength = text.length;
  
  if (secretLength > textLength) {
    throw new Error('Secret message is too long for the cover text.');
  }

  // Embed the secret characters into the cover text
  for (let i = 0; i < textLength; i++) {
    result += text[i];
    if (i < secretLength) {
      result += binarySecret[i] === '1' ? ZERO_WIDTH_JOINER : ZERO_WIDTH_NON_JOINER;
    }
  }

  return result;
}

self.onmessage = function (e) {
  try {
    const { text, secret } = e.data;
    if (!text || !secret) {
      throw new Error('Missing "text" or "secret" in input data.');
    }
    const result = embed(text, secret);
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
