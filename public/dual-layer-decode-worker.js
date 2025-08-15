
// dual-layer-decode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

const DECOY_MARKER = "[DECOY_MSG]";
const SECRET_MARKER = "[SECRET_MSG]";
const END_MARKER = "[END]";

// Helper function to decode a message from image data
function decodeMessageFromImageData(imageData, marker, password) {
    const data = imageData.data;
    let binaryMessage = '';
    let charCode = '';
    let foundMarker = false;
    let startIndex = -1;

    // Find the start of the marker
    let markerBinary = '';
    for (let i = 0; i < marker.length; i++) {
        markerBinary += marker.charCodeAt(i).toString(2).padStart(8, '0');
    }

    let tempBinary = '';
    for (let i = 0; i < data.length; i += 1) {
        // Skip alpha channel
        if ((i + 1) % 4 === 0) continue;

        tempBinary += (data[i] & 1).toString();

        if (tempBinary.length > markerBinary.length) {
            tempBinary = tempBinary.substring(1);
        }

        if (tempBinary === markerBinary) {
            foundMarker = true;
            startIndex = i + 1;
            break;
        }
    }

    if (!foundMarker) {
        throw new Error(`Could not find the ${marker} marker. The image may not contain this layer or is corrupted.`);
    }

    // Extract message bits after the marker
    for (let i = startIndex; i < data.length; i++) {
        // Skip alpha channel
        if ((i + 1) % 4 === 0) continue;

        binaryMessage += (data[i] & 1).toString();

        // Check for end marker
        if (binaryMessage.endsWith('01011011' + '01000101' + '01001110' + '01000100' + '01011101')) { // [END]
             // Remove end marker from binary message
            binaryMessage = binaryMessage.slice(0, -40);
            break;
        }
    }
    
    // Convert binary string to text
    let message = '';
    for (let i = 0; i < binaryMessage.length; i += 8) {
        charCode = parseInt(binaryMessage.substring(i, i + 8), 2);
        message += String.fromCharCode(charCode);
    }

    try {
        // If there's a password, decrypt. Otherwise, check if it's encrypted.
        if (password) {
            const decrypted = CryptoJS.AES.decrypt(message, password).toString(CryptoJS.enc.Utf8);
            if (!decrypted) {
                throw new Error("decryption failed");
            }
            return decrypted;
        } else {
            // Check if it looks like a salted CryptoJS encrypted string
            if (message.startsWith('U2FsdGVkX')) {
                 throw new Error("password is required");
            }
            // If not encrypted and no password, return as is
            return message;
        }
    } catch(e) {
        // This catch block handles JSON parsing errors from CryptoJS, which often indicate an incorrect password.
        throw new Error("Incorrect password or corrupted data.");
    }
}


self.onmessage = function (e) {
    try {
        const { imageData, password, level } = e.data;
        
        if (level === 'decoy') {
            const decoyMessage = decodeMessageFromImageData(imageData, DECOY_MARKER, password);
            self.postMessage({ decoyMessage });
        } else if (level === 'secret') {
            // To decode the secret, we first need to extract the decoy message's full payload
            // to know where the secret message *could* start. This is complex and requires
            // the same logic as above, but then we need to do it again for the secret.
            // For this implementation, we assume the secret is hidden in the *original* image data
            // but using a different LSB bit or a different pattern. For simplicity, we'll just
            // use a different marker.
            const secretMessage = decodeMessageFromImageData(imageData, SECRET_MARKER, password);
             self.postMessage({ secretMessage });
        } else {
            throw new Error('Invalid decoding level specified.');
        }

    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
