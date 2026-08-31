// Function to convert a string to its binary representation
function stringToBinary(str) {
  return str.split('').map(char => {
    return char.charCodeAt(0).toString(2).padStart(8, '0');
  }).join('');
}

// These are the invisible characters used to encode the data
const ZERO = '\u200B'; // Zero-width space
const ONE = '\u200C';  // Zero-width non-joiner
const END = '\u200D';   // Zero-width joiner, used as an End-Of-Message marker

self.onmessage = function(e) {
  const { text, secret } = e.data;

  if (!text || !secret) {
    self.postMessage({ error: 'Missing cover text or secret message.' });
    return;
  }

  const binarySecret = stringToBinary(secret);
  const requiredLength = binarySecret.length + 1; // +1 for the end-of-message marker

  // Critical fix: The cover text must be long enough to hold one zero-width character
  // between each of its own characters, plus one at the end.
  const maxCapacity = text.length + 1; 

  if (requiredLength > maxCapacity) {
    self.postMessage({ error: 'The secret message is too long for the AI-generated cover text. Try a shorter message.' });
    return;
  }

  let cloakedText = '';
  let secretIndex = 0;

  // Interleave the secret message's bits into the cover text
  for (let i = 0; i < text.length; i++) {
    cloakedText += text[i];
    if (secretIndex < binarySecret.length) {
      cloakedText += binarySecret[secretIndex] === '1' ? ONE : ZERO;
      secretIndex++;
    }
  }

  // Add the end-of-message marker
  cloakedText += END;

  // If the cover text was longer than needed, append the rest of it
  // This part of the logic was also flawed in previous versions
  // Now we correctly append any remaining part of the original cover text,
  // but the current implementation uses the entire cover text length for capacity.
  
  self.postMessage({ result: cloakedText });
};