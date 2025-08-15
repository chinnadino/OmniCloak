
// A robust, self-contained web worker for dual-layer message decoding.

const textToBinary = (text) => {
  return text
    .split("")
    .map((char) => char.charCodeAt(0).toString(2).padStart(8, "0"))
    .join("");
};

const binaryToText = (binary) => {
  if (binary.length % 8 !== 0) {
    console.error("Binary string length is not a multiple of 8");
    binary = binary.slice(0, Math.floor(binary.length / 8) * 8);
  }
  let text = "";
  for (let i = 0; i < binary.length; i += 8) {
    const byte = binary.substr(i, 8);
    text += String.fromCharCode(parseInt(byte, 2));
  }
  return text;
};

// --- Main Decode Logic ---
function decodeMessage(imageData, marker) {
  const { data } = imageData;
  let binaryMessage = "";
  let markerFound = false;
  let markerBuffer = "";
  const markerBinary = textToBinary(marker);

  for (let i = 0; i < data.length; i += 1) {
    if (i % 4 === 3) continue; // Skip alpha channel

    const bit = data[i] & 1;
    binaryMessage += bit;

    if (!markerFound) {
      markerBuffer += bit;
      if (markerBuffer.length > markerBinary.length) {
        markerBuffer = markerBuffer.slice(1);
      }
      if (markerBuffer === markerBinary) {
        markerFound = true;
        binaryMessage = ""; // Reset to capture content after marker
      }
    }
  }

  if (!markerFound) {
    throw new Error(`Could not find the ${marker} marker. This might not be a valid image or the data is corrupted.`);
  }

  // Once marker is found, the rest of binaryMessage is the content
  const passwordLengthBinary = binaryMessage.substring(0, 16);
  const passwordLength = parseInt(passwordLengthBinary, 2);
  const passwordBinary = binaryMessage.substring(16, 16 + passwordLength * 8);
  const password = binaryToText(passwordBinary);

  const messageLengthBinary = binaryMessage.substring(16 + passwordLength * 8, 16 + passwordLength * 8 + 32);
  const messageLength = parseInt(messageLengthBinary, 2);
  const messageBinary = binaryMessage.substring(16 + passwordLength * 8 + 32, 16 + passwordLength * 8 + 32 + messageLength * 8);
  const message = binaryToText(messageBinary);
  
  return { password, message };
}

self.onmessage = function (e) {
  const { imageData, password: inputPassword, level } = e.data;

  try {
    const marker = level === 'decoy' ? '[DECOY_MSG]' : '[SECRET_MSG]';
    const { password: storedPassword, message } = decodeMessage(imageData, marker);

    // If a password was stored, it must match the input password
    if (storedPassword && storedPassword !== inputPassword) {
      throw new Error("Incorrect password.");
    }
    
    // If no password was stored, but one was provided, that's also an error (for decoy logic)
    if (!storedPassword && inputPassword && level === 'decoy') {
        // This case is ambiguous. Let's treat it as if the message is just open.
        // Or throw an error if strictness is required. For now, we allow it.
    }

    self.postMessage({ level, message });
  } catch (err) {
    self.postMessage({ error: err.message });
  }
};
