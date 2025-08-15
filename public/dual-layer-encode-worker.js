// dual-layer-encode-worker.js
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

// --- Helper Functions ---
function textToBinary(text) {
  return text.split('').map(char => {
    return char.charCodeAt(0).toString(2).padStart(8, '0');
  }).join('');
}

function encodeMessage(imageData, message, password) {
  let encryptedMessage = message;
  if (password) {
      encryptedMessage = CryptoJS.AES.encrypt(message, password).toString();
  }
  
  const binaryPassword = textToBinary(password || "");
  const binaryMessage = textToBinary(encryptedMessage);
  
  const passMarker = textToBinary('[PASS]');
  const passTerminator = textToBinary('[END_PASS]');
  const msgMarker = textToBinary('[SECRET_MSG]');
  const msgTerminator = textToBinary('[END_SECRET_MSG]');
  
  const fullBinaryPayload = passMarker + binaryPassword + passTerminator + msgMarker + binaryMessage + msgTerminator;

  if (fullBinaryPayload.length > imageData.data.length * 0.75) {
    throw new Error("Secret message is too long for this image.");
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
    const { imageData, message, password } = e.data;
    const finalImageData = encodeMessage(imageData, message, password);
    self.postMessage({ imageData: finalImageData }, [finalImageData.data.buffer]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
