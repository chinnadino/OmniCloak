// DECODER for SECRET message

// This helper function converts a binary string (e.g., "0110100001101001") to a text string.
function binaryToText(binary) {
    let text = '';
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        text += String.fromCharCode(parseInt(byte, 2));
    }
    return text;
}

// This helper function converts a text string to a binary string.
function textToBinary(text) {
  return text.split('').map(char => {
    return char.charCodeAt(0).toString(2).padStart(8, '0');
  }).join('');
}


// This helper function extracts the hidden message from the image data.
function decodeMessage(imageData, password) {
  const data = imageData.data;
  const passwordBinary = password ? textToBinary(password) : '';
  const marker = textToBinary(`[SECRET_MSG:${passwordBinary}]`);
  
  let binaryMessage = '';
  let markerIndex = 0;
  let messageStarted = false;
  let bitCount = 0;
  
  for (let i = 0; i < data.length; i += 4) {
    for (let j = 0; j < 3; j++) {
      const lsb = data[i + j] & 1;

      if (messageStarted) {
          binaryMessage += lsb;
          bitCount++;
          if (bitCount >= 32) { // Assuming the first 32 bits store the length
              const messageLength = parseInt(binaryMessage.substring(0, 32), 2);
              if (binaryMessage.length === 32 + messageLength) {
                  const finalMessage = binaryMessage.substring(32);
                   if (password) {
                      try {
                          // Placeholder for actual decryption
                           // For now, just check if password seems right by assumption
                           return finalMessage;
                      } catch (e) {
                          throw new Error("Decryption failed. Incorrect password?");
                      }
                  }
                  return finalMessage;
              }
          }
      } else {
        if (lsb === parseInt(marker[markerIndex], 2)) {
          markerIndex++;
          if (markerIndex === marker.length) {
            messageStarted = true;
          }
        } else {
          markerIndex = 0;
        }
      }
    }
  }
  
  throw new Error("Secret message marker not found.");
}


self.onmessage = function (e) {
    try {
        const { imageData, password } = e.data;
        const binaryMessage = decodeMessage(imageData, password);
        const message = binaryToText(binaryMessage);
        postMessage({ message });
    } catch (error) {
        postMessage({ error: error.message });
    }
};
