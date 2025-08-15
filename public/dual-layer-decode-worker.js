
// A more robust LSB steganography worker for dual-layer decoding.
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');


// --- UTILITY FUNCTIONS ---

// Converts a string to an array of bits.
const stringToBits = (str) => {
    let bits = [];
    for (let i = 0; i < str.length; i++) {
        let charCode = str.charCodeAt(i);
        // Get 8 bits for each character
        for (let j = 7; j >= 0; j--) {
            bits.push((charCode >> j) & 1);
        }
    }
    return bits;
};

// Converts an array of bits back to a string.
const bitsToString = (bits) => {
    let str = "";
    for (let i = 0; i < bits.length; i += 8) {
        let byteBits = bits.slice(i, i + 8);
        if (byteBits.length < 8) continue; // Ignore incomplete bytes
        let charCode = 0;
        for (let j = 0; j < 8; j++) {
            charCode = (charCode << 1) | byteBits[j];
        }
        str += String.fromCharCode(charCode);
    }
    return str;
};

// Decodes bits from the image data's least significant bits (LSB).
const decodeBits = (imageData, bitCount) => {
    let bits = [];
    const data = imageData.data;
    for (let i = 0; i < data.length && bits.length < bitCount; i++) {
        if ((i + 1) % 4 !== 0) { // Skip alpha channel
            bits.push(data[i] & 1);
        }
    }
    return bits;
};


// Main decoding logic for a single layer.
const decodeMessage = (imageData, marker, password) => {
    const data = imageData.data;
    const markerBits = stringToBits(marker);
    const markerLength = markerBits.length;
    const maxCapacity = data.length * 3 / 4; // Max bits available (RGB channels)

    let bitIndex = 0;
    let foundMarker = false;

    // Search for the marker in the image data
    for (let i = 0; i < data.length && bitIndex <= maxCapacity - markerLength; i++) {
        if ((i + 1) % 4 === 0) continue; // Skip alpha channel

        // Check if the next sequence of bits matches the marker
        let potentialMarkerBits = [];
        let tempIndex = i;
        while(potentialMarkerBits.length < markerLength && tempIndex < data.length) {
            if((tempIndex + 1) % 4 !== 0) {
                potentialMarkerBits.push(data[tempIndex] & 1);
            }
            tempIndex++;
        }

        if (potentialMarkerBits.every((bit, idx) => bit === markerBits[idx])) {
            foundMarker = true;
            bitIndex = i; // Start of the marker found
            break;
        }
    }

    if (!foundMarker) {
        throw new Error(`Could not find the ${marker} marker. The image may not contain this layer or is corrupted.`);
    }

    // Position the bit index right after the marker
    let pixelIndex = bitIndex;
    let bitsReadForMarker = 0;
    while(bitsReadForMarker < markerLength) {
        if ((pixelIndex + 1) % 4 !== 0) {
            bitsReadForMarker++;
        }
        pixelIndex++;
    }


    // --- Extract Password Length (next 8 bits) ---
    let passwordLengthBits = [];
    let tempPixelIndex = pixelIndex;
    while(passwordLengthBits.length < 8 && tempPixelIndex < data.length) {
        if ((tempPixelIndex + 1) % 4 !== 0) {
           passwordLengthBits.push(data[tempPixelIndex] & 1);
        }
        tempPixelIndex++;
    }
    const passwordLength = parseInt(bitsToString(passwordLengthBits), 2);
    pixelIndex = tempPixelIndex;

    // --- Extract Password ---
    let extractedPasswordBits = [];
    tempPixelIndex = pixelIndex;
     while(extractedPasswordBits.length < passwordLength * 8 && tempPixelIndex < data.length) {
        if ((tempPixelIndex + 1) % 4 !== 0) {
           extractedPasswordBits.push(data[tempPixelIndex] & 1);
        }
        tempPixelIndex++;
    }
    const extractedPassword = bitsToString(extractedPasswordBits);
    pixelIndex = tempPixelIndex;

    // --- Extract Message Length (next 32 bits) ---
    let msgLengthBits = [];
    tempPixelIndex = pixelIndex;
     while(msgLengthBits.length < 32 && tempPixelIndex < data.length) {
        if ((tempPixelIndex + 1) % 4 !== 0) {
           msgLengthBits.push(data[tempPixelIndex] & 1);
        }
        tempPixelIndex++;
    }
    const msgLength = parseInt(bitsToString(msgLengthBits), 2);
    pixelIndex = tempPixelIndex;


    // --- Extract Message ---
    let msgBits = [];
    tempPixelIndex = pixelIndex;
     while(msgBits.length < msgLength * 8 && tempPixelIndex < data.length) {
        if ((tempPixelIndex + 1) % 4 !== 0) {
           msgBits.push(data[tempPixelIndex] & 1);
        }
        tempPixelIndex++;
    }

    let message = bitsToString(msgBits);

    // --- Decrypt if necessary ---
    if (extractedPassword) {
        if (!password) {
            throw new Error("Message is encrypted, but no password was provided.");
        }
        if (password !== extractedPassword) {
             throw new Error("Incorrect password for this layer.");
        }
        try {
            const bytes = CryptoJS.AES.decrypt(message, password);
            const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
            if (!decryptedMessage) {
                 throw new Error("Decryption failed. The password may be incorrect or the data is corrupted.");
            }
            return decryptedMessage;
        } catch (e) {
            throw new Error("Decryption failed. The password may be incorrect or the data is corrupted.");
        }
    }

    return message;
};


self.onmessage = (event) => {
    const { imageData, password, level } = event.data;

    try {
        if (level === 'decoy') {
            const message = decodeMessage(imageData, '[DECOY_MSG]', password);
            self.postMessage({ level: 'decoy', message });
        } else if (level === 'secret') {
            const message = decodeMessage(imageData, '[SECRET_MSG]', password);
            self.postMessage({ level: 'secret', message });
        } else {
            throw new Error('Invalid decoding level specified.');
        }
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
