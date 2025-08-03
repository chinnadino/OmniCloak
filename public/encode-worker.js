// public/encode-worker.js

const EOM = '::EOM::';

// Function to convert a string to its binary representation
function messageToBinary(message) {
  let binary = '';
  for (let i = 0; i < message.length; i++) {
    const charCode = message.charCodeAt(i).toString(2);
    binary += '0'.repeat(8 - charCode.length) + charCode;
  }
  return binary;
}

self.onmessage = function (e) {
  try {
    const { imageData, message, fileType } = e.data;
    const data = imageData.data;
    
    const binaryMessage = messageToBinary(message + EOM);

    if (binaryMessage.length > (data.length / 4) * 3) {
      throw new Error('Message is too long for this image.');
    }

    let charIndex = 0;
    for (let i = 0; i < data.length; i++) {
      if ((i + 1) % 4 === 0) { // Skip alpha channel
        continue;
      }
      
      if (charIndex < binaryMessage.length) {
        // Clear the least significant bit
        const originalValue = data[i];
        const bit = parseInt(binaryMessage[charIndex], 2);
        data[i] = (originalValue & 254) | bit;
        charIndex++;
      } else {
        break; // Stop when the whole message is encoded
      }
    }
    
    // Convert the modified ImageData to a Data URL
    const canvas = new OffscreenCanvas(imageData.width, imageData.height);
    const ctx = canvas.getContext('2d');
    ctx.putImageData(imageData, 0, 0);
    
    canvas.convertToBlob({ type: fileType }).then(blob => {
        const reader = new FileReader();
        reader.onload = function(event) {
            self.postMessage({ encodedUrl: event.target.result });
        };
        reader.readAsDataURL(blob);
    });

  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
