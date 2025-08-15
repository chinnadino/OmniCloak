
// dual-layer-decode-worker.js
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

const DELIMITER = "\u0000\u0000\u0000\u0000\u0000"; // 5 null characters

/**
 * Extracts the least significant bit from a color component.
 * @param {number} colorComponent - The color component (r, g, or b).
 * @returns {string} '1' or '0'.
 */
function extractLsb(colorComponent) {
    return (colorComponent & 1).toString();
}

/**
 * Decodes a message from an ImageData object.
 * @param {ImageData} imageData - The image data to decode from.
 * @param {string} password - The password for decryption.
 * @returns {{ message: string, finalBitIndex: number }} - The decoded message and the index of the last bit read.
 * @throws {Error} - If no message is found or decryption fails.
 */
function decodeMessageFromImageData(imageData, password) {
    const data = imageData.data;
    let binaryMessage = "";
    let finalBitIndex = 0;

    for (let i = 0; i < data.length; i += 4) {
        binaryMessage += extractLsb(data[i]);
        binaryMessage += extractLsb(data[i + 1]);
        binaryMessage += extractLsb(data[i + 2]);

        const delimiterIndex = binaryMessage.lastIndexOf(DELIMITER);
        if (delimiterIndex !== -1) {
            finalBitIndex = i;
            binaryMessage = binaryMessage.substring(0, delimiterIndex);
            break;
        }
    }
    
    if (binaryMessage.lastIndexOf(DELIMITER) === -1 && binaryMessage.length === Math.floor(data.length / 4) * 3) {
         throw new Error("No secret message found.");
    }

    let messageJson;
    try {
        messageJson = binaryMessage.match(/.{1,16}/g)
            .map(byte => String.fromCharCode(parseInt(byte, 2)))
            .join('');
    } catch(e) {
         throw new Error("Failed to parse binary data. The file may be corrupt or not contain a valid message.");
    }


    let parsedMessage;
    try {
        parsedMessage = JSON.parse(messageJson);
    } catch (e) {
        throw new Error("Failed to parse message data. The file may not contain a valid message.");
    }

    if (parsedMessage.encrypted) {
        if (!password) {
            throw new Error("A password is required to decode this message.");
        }
        try {
            const decrypted = CryptoJS.AES.decrypt(parsedMessage.message, password).toString(CryptoJS.enc.Utf8);
            if (!decrypted) {
                 throw new Error("Incorrect password or corrupt data.");
            }
            return { message: decrypted, finalBitIndex };
        } catch (e) {
             throw new Error("Incorrect password or corrupt data.");
        }
    } else {
        return { message: parsedMessage.message, finalBitIndex };
    }
}


self.onmessage = function(e) {
    const { imageData, password, level } = e.data;

    try {
        if (level === 'decoy') {
            const { message } = decodeMessageFromImageData(imageData, password);
            self.postMessage({ decoyMessage: message });
        } else if (level === 'secret') {
            // To get the secret message, we must first find where the decoy message ended.
            // We decode the decoy layer *without* a password, just to find the end position.
            const { finalBitIndex } = decodeMessageFromImageData(imageData, '');
            
            // Now, we create a "view" of the image data starting AFTER the decoy message.
            // We can't actually create a new ImageData, but we can treat the original data array
            // as if it starts from the end of the decoy message.
            const secretImageData = {
                data: imageData.data.slice(finalBitIndex + 4), // +4 to skip the delimiter pixel
                width: imageData.width, // These are not used but good to keep
                height: imageData.height,
            };
            
            // Now decode the secret message from this "second part" of the image data.
            // The password provided is for this secret layer.
            const { message } = decodeMessageFromImageData(secretImageData, password);
            self.postMessage({ secretMessage: message });

        } else {
            throw new Error('Invalid decoding level specified.');
        }

    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
