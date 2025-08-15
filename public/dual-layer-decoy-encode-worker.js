// Encodes an unencrypted message into the LSBs of an image's blue channel.
// This is for the "decoy" message which is easy to find.

self.onmessage = function (e) {
  const { imageData, message } = e.data;
  const pixels = imageData.data;
  const marker = '[DECOY_MSG]';

  // Function to convert a text string to a binary string
  function textToBinary(text) {
    return text.split('').map(char => {
      return char.charCodeAt(0).toString(2).padStart(8, '0');
    }).join('');
  }
  
  const binaryMessage = textToBinary(message);
  const binaryMarker = textToBinary(marker);
  const lengthBinary = binaryMessage.length.toString(2).padStart(32, '0');
  const fullBinary = binaryMarker + lengthBinary + binaryMessage;

  // Check if the message is too long for the image
  if (fullBinary.length > (pixels.length / 4)) {
    self.postMessage({ error: 'Decoy message is too long for this image.' });
    return;
  }

  // Embed the full binary data into the blue channel (every 4th value starting at index 2)
  for (let i = 0; i < fullBinary.length; i++) {
    const pixelIndex = (i * 4) + 2; // Blue channel of the i-th pixel
    pixels[pixelIndex] = (pixels[pixelIndex] & 0xFE) | parseInt(fullBinary[i], 2);
  }

  self.postMessage({ imageData }, [imageData.data.buffer]);
};
