// public/decode-worker.js

const EOM = '::EOM::';

function binaryToMessage(binary) {
  let message = '';
  for (let i = 0; i < binary.length; i += 8) {
    const byte = binary.slice(i, i + 8);
    if (byte.length === 8) {
      message += String.fromCharCode(parseInt(byte, 2));
    }
  }
  return message;
}

self.onmessage = function (e) {
  try {
    const { imageData } = e.data;
    const data = imageData.data;
    let binaryMessage = '';

    for (let i = 0; i < data.length; i++) {
      if ((i + 1) % 4 === 0) { // Skip alpha channel
        continue;
      }
      
      binaryMessage += (data[i] & 1).toString();
      
      // Check every 8 bits (1 character) if we have the EOM marker
      if (binaryMessage.length % (EOM.length * 8) === 0) {
        const decodedText = binaryToMessage(binaryMessage);
        if (decodedText.endsWith(EOM)) {
            self.postMessage({ message: decodedText.slice(0, -EOM.length) });
            return;
        }
      }
    }
    
    // If we get here, the EOM was not found.
    self.postMessage({ message: null });

  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
