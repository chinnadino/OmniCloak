
// A web worker to embed a secret message into a text string using zero-width characters.

// Converts a string to a binary representation
const stringToBinary = (str) => {
  return str.split('').map(char => {
    return char.charCodeAt(0).toString(2).padStart(16, '0');
  }).join('');
};

// Embeds the secret using zero-width characters
const embed = ({ text, secret }) => {
  const binarySecret = stringToBinary(secret);

  // Use a sequence of zero-width characters to represent binary 0 and 1
  const zero = '\u200B'; // Zero-width space
  const one = '\u200C';  // Zero-width non-joiner

  let cloakedText = text;
  for (let i = 0; i < binarySecret.length; i++) {
    const char = binarySecret.charAt(i);
    cloakedText += (char === '1' ? one : zero);
  }

  return cloakedText;
};

self.onmessage = (e) => {
  const { text, secret } = e.data;
  if (!text || !secret) {
    self.postMessage({ error: 'Text and secret message are required.' });
    return;
  }

  try {
    const result = embed({ text, secret });
    self.postMessage({ result });
  } catch (err) {
    self.postMessage({ error: err.message || 'An unknown error occurred during encoding.' });
  }
};
