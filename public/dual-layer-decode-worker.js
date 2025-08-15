// This file is intentionally left blank because it has been superseded by the dual-layer-decoy and dual-layer workers
// This is for the secret, encrypted message, using LSBs of red and green channels.
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js');

// Function to convert a text string to a binary string
function textToBinary(text) {
    return text.split('').map(char => {
      return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
}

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

self.onmessage = function (e) {
  const { imageData, password } = e.data;
  const pixels = imageData.data;

  // The marker is now based on the password
  const marker = `[SECRET_MSG:${password || ''}]`;
  const markerBinary = textToBinary(marker);

  let binaryString = '';
  let markerFound = false;
  let markerIndex = 0;
  let bitCount = 0;
  
  // Use red and green channels for the secret message
  for (let i = 0; i < pixels.length; i += 4) {
    // Red channel
    let bit = pixels[i] & 1;
    binaryString += bit;

    // Green channel
    bit = pixels[i + 1] & 1;
    binaryString += bit;
  }
  
  const markerPosition = binaryString.indexOf(markerBinary);

  if (markerPosition === -1) {
    // Check if it looks like there's an encrypted message but the password is wrong
    const potentialMarker = binaryString.indexOf(textToBinary('[SECRET_MSG:'));
    if (potentialMarker !== -1) {
        self.postMessage({ error: 'Incorrect password' });
    } else {
        self.postMessage({ error: 'No secret message found' });
    }
    return;
  }

  const messageStartIndex = markerPosition + markerBinary.length;
  const lengthBinary = binaryString.slice(messageStartIndex, messageStartIndex + 32);
  const messageLength = parseInt(lengthBinary, 2);

  const messageBinary = binaryString.slice(messageStartIndex + 32, messageStartIndex + 32 + messageLength);

  if (messageBinary.length < messageLength) {
    self.postMessage({ error: 'Incomplete secret message found.' });
    return;
  }

  let finalMessage = binaryToText(messageBinary);
  
  // Decrypt if password was used
  if (password) {
    try {
        const decrypted = CryptoJS.AES.decrypt(finalMessage, password).toString(CryptoJS.enc.Utf8);
        if (!decrypted) {
            self.postMessage({ error: 'Incorrect password' });
            return;
        }
        finalMessage = decrypted;
    } catch(err) {
        self.postMessage({ error: 'Incorrect password' });
        return;
    }
  }

  self.postMessage({ message: finalMessage });
};
