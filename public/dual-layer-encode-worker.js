// This worker encodes the secret, encrypted message into the red and green LSBs.
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js');

// Function to convert a text string to a binary string
function textToBinary(text) {
  return text.split('').map(char => {
    return char.charCodeAt(0).toString(2).padStart(8, '0');
  }).join('');
}

self.onmessage = function (e) {
  let { imageData, message, password } = e.data;
  const pixels = imageData.data;

  // Encrypt the message if a password is provided
  if (password) {
    message = CryptoJS.AES.encrypt(message, password).toString();
  }

  const binaryMessage = textToBinary(message);

  // The marker includes the password (or is empty) to ensure uniqueness
  const marker = `[SECRET_MSG:${password || ''}]`;
  const markerBinary = textToBinary(marker);

  const lengthBinary = binaryMessage.length.toString(2).padStart(32, '0');
  const fullBinary = markerBinary + lengthBinary + binaryMessage;

  // Check if message is too long (we have 2 bits per pixel)
  if (fullBinary.length > (pixels.length / 4) * 2) {
    self.postMessage({ error: 'Secret message is too long for this image.' });
    return;
  }

  // Embed into red and green channels
  for (let i = 0; i < fullBinary.length; i++) {
    const pixelComponentIndex = Math.floor(i / 2) * 4 + (i % 2);
    pixels[pixelComponentIndex] = (pixels[pixelComponentIndex] & 0xFE) | parseInt(fullBinary[i], 2);
  }

  self.postMessage({ imageData }, [imageData.data.buffer]);
};
