// dual-layer-decode-worker.js
importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');


const SECRET_MARKER = '[SECRET_MSG]';

// Corrected: No spaces, correct chunking
const binaryToText = (binary) => {
    let text = '';
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        if (byte.length === 8) {
            text += String.fromCharCode(parseInt(byte, 2));
        }
    }
    return text;
};

const decodeMessageFromImageData = (imageData, password) => {
    const data = imageData.data;
    let binaryString = '';
    let foundMarker = false;
    let markerBinary = '';
    
    for (let i = 0; i < SECRET_MARKER.length; i++) {
        markerBinary += SECRET_MARKER[i].charCodeAt(0).toString(2).padStart(8, '0');
    }

    let markerIndex = 0;
    let lengthBinary = '';
    let messageLength = 0;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i].toString(2).slice(-1);
        const g = data[i + 1].toString(2).slice(-1);
        const b = data[i + 2].toString(2).slice(-1);

        if (!foundMarker) {
            if (r === markerBinary[markerIndex]) markerIndex++; else markerIndex = 0;
            if (g === markerBinary[markerIndex]) markerIndex++; else markerIndex = 0;
            if (b === markerBinary[markerIndex]) markerIndex++; else markerIndex = 0;
            
            if (markerIndex === markerBinary.length) {
                foundMarker = true;
            }
        } else if (lengthBinary.length < 32) {
            lengthBinary += r + g + b;
        } else {
            if (messageLength === 0) {
                messageLength = parseInt(lengthBinary.substring(0, 32), 2);
                 if (isNaN(messageLength) || messageLength <= 0) {
                    throw new Error('Invalid message length detected.');
                }
            }
            
            if (binaryString.length < messageLength) {
                binaryString += r + g + b;
            } else {
                break;
            }
        }
    }

    if (!foundMarker) {
        throw new Error('Secret message marker not found.');
    }
    
    if (binaryString.length < messageLength) {
         throw new Error('Incomplete secret message found.');
    }

    const fullExtractedString = binaryToText(binaryString.substring(0, messageLength));

    // The format is: [encrypted_message_base64][password]
    const passwordDelimiterIndex = fullExtractedString.lastIndexOf(']');
    if (passwordDelimiterIndex === -1 || !fullExtractedString.endsWith(']')) {
        throw new Error("Invalid message format: password delimiter not found.");
    }

    const embeddedPassword = fullExtractedString.substring(passwordDelimiterIndex + 1, fullExtractedString.length - 1);
    const encryptedMessageBase64 = fullExtractedString.substring(0, passwordDelimiterIndex);

    // If there's an embedded password, it must match the provided one.
    if (embeddedPassword) {
        if (!password) {
            throw new Error("Password is required for this message.");
        }
        if (password !== embeddedPassword) {
            throw new Error("Incorrect password.");
        }
        // Decrypt the message
        const decryptedBytes = CryptoJS.AES.decrypt(encryptedMessageBase64, password);
        const decryptedText = decryptedBytes.toString(CryptoJS.enc.Utf8);
        if (!decryptedText) {
             throw new Error("Decryption failed. The password may be correct, but the data is corrupt.");
        }
        return decryptedText;

    } else {
        // No embedded password, so the provided password should also be empty.
        if (password) {
             throw new Error("Incorrect password. This message was not encrypted.");
        }
        // The message is the raw (but Base64 decoded) string
        return atob(encryptedMessageBase64);
    }
};

self.onmessage = (event) => {
    try {
        const { imageData, password } = event.data;
        const message = decodeMessageFromImageData(imageData, password);
        self.postMessage({ message });
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
