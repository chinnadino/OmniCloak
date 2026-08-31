/**
 * @fileoverview A web worker for decoding a secret message hidden in text with zero-width characters.
 */

// Define the zero-width characters used for encoding
const ZERO_WIDTH_SPACE = '\u200B'; // Represents a '0' bit
const ZERO_WIDTH_NON_JOINER = '\u200C'; // Represents a '1' bit
const ZERO_WIDTH_JOINER = '\u200D'; // Used in the end-of-message marker

// End-of-message (EOM) marker to signify the end of the hidden data
const EOM_MARKER = ZERO_WIDTH_JOINER + ZERO_WIDTH_NON_JOINER + ZERO_WIDTH_JOINER;

/**
 * Converts a binary string back to a regular string.
 * @param {string} binary The binary string.
 * @returns {string} The decoded string.
 */
function binaryToString(binary) {
  if (binary.length % 16 !== 0) {
    // Data is likely corrupted if not in 16-bit chunks.
    return null;
  }
  return binary
    .match(/.{1,16}/g)
    .map((chunk) => String.fromCharCode(parseInt(chunk, 2)))
    .join('');
}


/**
 * Extracts a hidden binary message from text.
 * @param {string} text The text containing the hidden message.
 * @returns {string | null} The extracted binary message, or null if not found.
 */
function unhide(text) {
  let binaryMessage = '';

  // Check for the EOM marker first to determine if there's a message.
  const eomIndex = text.lastIndexOf(EOM_MARKER);
  if (eomIndex === -1) {
    return null; // No message found.
  }
  
  // Only process the part of the text that contains the message.
  const cloakedText = text.substring(0, eomIndex);

  for (const char of cloakedText) {
    if (char === ZERO_WIDTH_SPACE) {
      binaryMessage += '0';
    } else if (char === ZERO_WIDTH_NON_JOINER) {
      binaryMessage += '1';
    }
  }

  return binaryMessage || null;
}


self.onmessage = function (e) {
  const { text } = e.data;
  if (!text) {
    // Post a null result if no text is provided.
    self.postMessage({ result: null });
    return;
  }

  const binaryMessage = unhide(text);

  if (binaryMessage) {
    const secret = binaryToString(binaryMessage);
    if (secret) {
        // Post the successful result.
        self.postMessage({ result: secret });
    } else {
        // Post an error if binary data is malformed.
        self.postMessage({ error: 'Found hidden data, but it was corrupted or in an invalid format.' });
    }
  } else {
    // Post a null result if no hidden message is found.
    self.postMessage({ result: null });
  }
};
