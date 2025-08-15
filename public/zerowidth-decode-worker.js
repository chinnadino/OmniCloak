
// A web worker to extract a secret message hidden with zero-width characters from a string.

// Converts a binary string back to a regular string
const binaryToString = (binary) => {
  const chars = [];
  for (let i = 0; i < binary.length; i += 16) {
    const chunk = binary.substring(i, i + 16);
    chars.push(String.fromCharCode(parseInt(chunk, 2)));
  }
  return chars.join('');
};


// Extracts the secret message from zero-width characters
const extract = ({ text }) => {
  const zero = '\u200B'; // Zero-width space
  const one = '\u200C';  // Zero-width non-joiner

  let binarySecret = '';
  for (let i = 0; i < text.length; i++) {
    const char = text.charAt(i);
    if (char === zero) {
      binarySecret += '0';
    } else if (char === one) {
      binarySecret += '1';
    }
  }

  // Ensure we have a complete binary string (multiple of 16 bits)
  const remainder = binarySecret.length % 16;
  if (remainder !== 0) {
      // This indicates a potentially corrupt or incomplete message
      binarySecret = binarySecret.substring(0, binarySecret.length - remainder);
  }

  if (binarySecret.length === 0) {
    return null; // No message found
  }
  
  return binaryToString(binarySecret);
};

self.onmessage = (e) => {
  const { text } = e.data;
  if (!text) {
    self.postMessage({ error: 'Text to decode is required.' });
    return;
  }

  try {
    const result = extract({ text });
    self.postMessage({ result });
  } catch (err) {
    self.postMessage({ error: err.message || 'An unknown error occurred during decoding.' });
  }
};
