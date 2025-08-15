// Decodes an unencrypted message from the LSBs of an image's blue channel
// This worker is intentionally simple and does not handle encryption.

self.onmessage = function (e) {
  const { imageData } = e.data;
  const pixels = imageData.data;
  const marker = '[DECOY_MSG]';
  const markerBinary = textToBinary(marker);
  
  let binaryString = '';
  let markerFound = false;
  let markerIndex = 0;

  // Function to convert a binary string to a text string
  function binaryToText(binary) {
    let text = '';
    for (let i = 0; i < binary.length; i += 8) {
      const byte = binary.substr(i, 8);
      if (byte.length === 8) {
        text += String.fromCharCode(parseInt(byte, 2));
      }
    }
    return text;
  }

  // Function to convert a text string to a binary string
  function textToBinary(text) {
    return text.split('').map(char => {
      return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
  }

  // Find the marker in the blue channel (every 4th value starting from index 2)
  for (let i = 2; i < pixels.length; i += 4) {
    const bit = pixels[i] & 1;
    if (!markerFound) {
      if (bit === parseInt(markerBinary[markerIndex], 2)) {
        markerIndex++;
        if (markerIndex === markerBinary.length) {
          markerFound = true;
        }
      } else {
        markerIndex = 0; // Reset if the sequence is broken
      }
    } else {
      binaryString += bit;
      // The length is embedded in the first 32 bits after the marker
      if (binaryString.length === 32) {
        const messageLength = parseInt(binaryString.slice(0, 32), 2);
        // +32 because we already have the length bits
        if ((binaryString.length - 32) >= messageLength) {
          break; 
        }
      }
    }
  }

  if (!markerFound) {
    self.postMessage({ error: 'Decoy message marker not found.' });
    return;
  }

  // Extract message length (first 32 bits)
  const messageLength = parseInt(binaryString.slice(0, 32), 2);
  // Extract message body
  const messageBinary = binaryString.slice(32, 32 + messageLength);

  if (messageBinary.length < messageLength) {
    self.postMessage({ error: 'Incomplete decoy message found.' });
    return;
  }

  const message = binaryToText(messageBinary);

  self.postMessage({ message });
};
