
const DECOY_MSG_MARKER = "[DECOY_MSG]";
const END_MARKER = "[END]";

// Helper function to convert a string to its binary representation
const textToBinary = (text) => {
  return text.split('').map(char => {
    return char.charCodeAt(0).toString(2).padStart(8, '0');
  }).join('');
};

// Main encoding function for decoy
const encodeDecoyMessage = ({ imageData, message }) => {
    const data = imageData.data;
    
    // Create the full payload with markers
    const payload = DECOY_MSG_MARKER + message + END_MARKER;
    const binaryPayload = textToBinary(payload);

    // Check if the message is too long for the image
    if (binaryPayload.length > data.length * 3 / 8) {
      throw new Error("Decoy message is too long for this image.");
    }
    
    // Embed the binary payload into the image data
    let dataIndex = 0;
    for (let i = 0; i < binaryPayload.length; i++) {
        const bit = binaryPayload[i];
        // Skip the alpha channel (every 4th value)
        if ((dataIndex + 1) % 4 === 0) {
            dataIndex++;
        }
        
        // Modify the LSB of the color channel
        data[dataIndex] = (data[dataIndex] & 0xFE) | parseInt(bit, 10);
        dataIndex++;
    }
    
    return imageData;
};


self.onmessage = (event) => {
    try {
        const { imageData, message } = event.data;
        const finalImageData = encodeDecoyMessage({ imageData, message });
        self.postMessage({ imageData: finalImageData }, [finalImageData.data.buffer]);
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
