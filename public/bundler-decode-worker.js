// public/bundler-decode-worker.js

const BUNDLER_MARKER = "BNDL";

function textToBinary(text) {
  return text
    .split("")
    .map((char) => char.charCodeAt(0).toString(2).padStart(8, "0"))
    .join("");
}

function binaryToText(binary) {
  return binary
    .match(/.{1,8}/g)
    .map((byte) => String.fromCharCode(parseInt(byte, 2)))
    .join("");
}

function getLSBData(imageData) {
    const { data } = imageData;
    const markerBinary = textToBinary(BUNDLER_MARKER);
    let binaryString = "";

    for (let i = 0; i < data.length; i += 1) {
        // We only care about RGB, not Alpha
        if ((i + 1) % 4 === 0) continue;
        
        binaryString += (data[i] & 1).toString();

        if (binaryString.endsWith(markerBinary)) {
            // Return the stream of bits that comes AFTER the marker
            return binaryString.slice(0, -markerBinary.length);
        }
    }
    return "";
}


self.onmessage = (event) => {
  try {
    const { imageData } = event.data;
    
    // 1. Find the marker and get the bit stream
    const bitStream = getLSBData(imageData);
    if (!bitStream) {
        throw new Error("No bundled file found in this image. Marker is missing.");
    }
    
    // 2. Extract metadata
    // Name length (32 bits / 4 bytes)
    const nameLengthBinary = bitStream.slice(0, 32);
    const nameLength = parseInt(nameLengthBinary, 2);

    // Type length (32 bits / 4 bytes)
    const typeLengthBinary = bitStream.slice(32, 64);
    const typeLength = parseInt(typeLengthBinary, 2);

    // File size (32 bits / 4 bytes)
    const fileSizeBinary = bitStream.slice(64, 96);
    const secretFileSize = parseInt(fileSizeBinary, 2);
    
    let currentPos = 96;

    // File name
    const nameBinary = bitStream.slice(currentPos, currentPos + nameLength * 8);
    const secretFileName = binaryToText(nameBinary);
    currentPos += nameLength * 8;
    
    // File type
    const typeBinary = bitStream.slice(currentPos, currentPos + typeLength * 8);
    const secretFileType = binaryToText(typeBinary);
    currentPos += typeLength * 8;

    // 3. Extract file data
    const fileDataBinary = bitStream.slice(currentPos, currentPos + secretFileSize * 8);
    if ((fileDataBinary.length / 8) !== secretFileSize) {
        throw new Error("File data is incomplete or corrupted.");
    }

    const secretFileBytes = new Uint8Array(
        fileDataBinary.match(/.{1,8}/g)?.map(byte => parseInt(byte, 2)) || []
    );

    const secretFileBuffer = secretFileBytes.buffer;

    // 4. Send back to the main thread
    self.postMessage({
      secretFileBuffer,
      secretFileName,
      secretFileType,
    }, [secretFileBuffer]);

  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
