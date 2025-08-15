// dual-layer-decoy-encode-worker.js

// --- Helper Functions ---
function textToBinary(text) {
  return text.split('').map(char => {
    return char.charCodeAt(0).toString(2).padStart(8, '0');
  }).join('');
}

function encodeMessage(imageData, message) {
  const binaryMessage = textToBinary(message);
  const marker = textToBinary('[DECOY_MSG]');
  const terminator = textToBinary('[END_DECOY_MSG]');
  const fullBinaryPayload = marker + binaryMessage + terminator;

  if (fullBinaryPayload.length > imageData.data.length * 0.75) {
    throw new Error("Message is too long for this image.");
  }

  const data = imageData.data;
  let dataIndex = 0;

  for (let i = 0; i < fullBinaryPayload.length; i++) {
    // Skip alpha channel
    if ((dataIndex + 1) % 4 === 0) {
      dataIndex++;
    }
    // Modify the LSB
    data[dataIndex] = (data[dataIndex] & 0xFE) | parseInt(fullBinaryPayload[i], 10);
    dataIndex++;
  }

  return imageData;
}


self.onmessage = function(e) {
  try {
    const { imageData, message } = e.data;
    const modifiedImageData = encodeMessage(imageData, message);
    // Crucially, post back the MODIFIED image data
    self.postMessage({ imageData: modifiedImageData }, [modifiedImageData.data.buffer]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
