// public/decode-worker.js

const END_OF_MESSAGE = "::EOM::";

self.onmessage = (event) => {
  const { imageData } = event.data;
  if (!imageData) {
    self.postMessage({ error: "No image data received" });
    return;
  }

  try {
    const data = imageData.data;
    let binaryString = "";
    
    // Extract LSBs from pixel data
    for (let i = 0; i < data.length; i++) {
      if ((i + 1) % 4 !== 0) { // Skip alpha channel
        binaryString += (data[i] & 1);
      }
    }

    let message = "";
    // Reconstruct message from binary string
    for (let i = 0; i < binaryString.length; i += 8) {
      const byte = binaryString.slice(i, i + 8);
      if (byte.length === 8) {
        const charCode = parseInt(byte, 2);
        message += String.fromCharCode(charCode);
      }
      
      // Check for End-Of-Message marker
      const eomIndex = message.indexOf(END_OF_MESSAGE);
      if (eomIndex !== -1) {
        self.postMessage({ message: message.substring(0, eomIndex) });
        return;
      }
    }
    
    // If EOM is not found after checking all data
    self.postMessage({ message: null });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};

    