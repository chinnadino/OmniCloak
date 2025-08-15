
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

const DATA_MARKER = '---STEGCLOAK---';
const DECOY_MARKER = '---DECOY---';
const SECRET_MARKER = '---SECRET---';

/**
 * LSB Steganography Decoding Function
 * Extracts a hidden message from an image's pixel data.
 * @param {ImageData} imageData - The pixel data of the source image.
 * @param {string} password - An optional password to decrypt the message.
 * @param {string} layerMarker - The marker for the layer to decode.
 * @returns {string} - The decoded message.
 */
function decode(imageData, password, layerMarker) {
    const data = imageData.data;
    let binaryMessage = '';
    let foundMarker = false;

    // Extract LSBs from color channels
    for (let i = 0; i < data.length; i++) {
        // Exclude alpha channel
        if ((i + 1) % 4 === 0) {
            continue;
        }
        binaryMessage += (data[i] & 1).toString();

        // Check every 8 bits (one character) for the data marker
        if (binaryMessage.length % 8 === 0) {
            const decodedChars = binaryMessage.match(/.{1,8}/g).map(byte => String.fromCharCode(parseInt(byte, 2))).join('');
            if (decodedChars.endsWith(DATA_MARKER)) {
                foundMarker = true;
                break;
            }
        }
    }

    if (!foundMarker) {
        throw new Error(`No ${layerMarker.replace(/---/g, '')} message found.`);
    }

    // Extract the raw payload
    let fullPayload = binaryMessage.match(/.{1,8}/g)
        .map(byte => String.fromCharCode(parseInt(byte, 2)))
        .join('');

    // Clean up the payload
    fullPayload = fullPayload.substring(0, fullPayload.lastIndexOf(DATA_MARKER));
    
    if (!fullPayload.startsWith(layerMarker)) {
         throw new Error(`Could not find a valid ${layerMarker.replace(/---/g, '')} message.`);
    }
    
    let messageContent = fullPayload.substring(layerMarker.length);

    // Decrypt if necessary
    if (messageContent.startsWith('encrypted::')) {
        if (!password) {
            throw new Error('Password is required to decode this message.');
        }
        const encryptedText = messageContent.substring('encrypted::'.length);
        try {
            const bytes = CryptoJS.AES.decrypt(encryptedText, password);
            const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
            if (!decryptedMessage) {
                 throw new Error('Incorrect password.');
            }
            return decryptedMessage;
        } catch (err) {
            throw new Error('Incorrect password.');
        }
    } else {
        // If the message is not encrypted but a password was provided,
        // it's likely the wrong password or wrong layer.
        if (password) {
            throw new Error('Incorrect password for this message layer.');
        }
        return messageContent;
    }
}


self.onmessage = function (e) {
    const { imageData, password, level } = e.data;
    
    try {
        if (level === 'decoy') {
            const decoyMessage = decode(imageData, password, DECOY_MARKER);
            self.postMessage({ decoyMessage });
        } else if (level === 'secret') {
            const secretMessage = decode(imageData, password, SECRET_MARKER);
            self.postMessage({ secretMessage });
        } else {
             throw new Error("Invalid decoding level specified.");
        }
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
