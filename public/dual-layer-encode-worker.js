
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

const DATA_MARKER = '---STEGCLOAK---';
const DECOY_MARKER = '---DECOY---';
const SECRET_MARKER = '---SECRET---';

/**
 * LSB Steganography Encoding Function
 * Hides a message within the least significant bits of an image's pixel data.
 * @param {ImageData} imageData - The pixel data of the source image.
 * @param {string} message - The message to hide.
 * @param {string} password - An optional password to encrypt the message.
 * @param {string} layerMarker - A marker to distinguish the data layer.
 * @returns {ImageData} - The modified image data containing the hidden message.
 */
function encode(imageData, message, password, layerMarker) {
    const data = imageData.data;
    let finalMessage = message;

    // Encrypt the message if a password is provided
    if (password) {
        finalMessage = CryptoJS.AES.encrypt(message, password).toString();
    }

    // Combine marker, encrypted status, and message
    const dataToHide = `${layerMarker}${password ? 'encrypted::' : ''}${finalMessage}${DATA_MARKER}`;

    // Convert message to binary
    let binaryMessage = '';
    for (let i = 0; i < dataToHide.length; i++) {
        binaryMessage += dataToHide[i].charCodeAt(0).toString(2).padStart(8, '0');
    }

    // Check if the message is too long for the image
    if (binaryMessage.length > data.length) {
        throw new Error(`Message too long for this image. Max length for this layer is approx ${Math.floor(data.length / 8)} characters.`);
    }

    // Hide the message in the LSB of the color channels
    for (let i = 0; i < binaryMessage.length; i++) {
        // Exclude alpha channel (every 4th value)
        const dataIndex = i - Math.floor(i / 3);
        if ((dataIndex + 1) % 4 === 0) {
            i += 1;
        }

        let pixel = data[i];
        // Clear the LSB and set it to the message bit
        pixel = (pixel & 0b11111110) | parseInt(binaryMessage[i % binaryMessage.length], 2);
        data[i] = pixel;
    }

    return imageData;
}


self.onmessage = function (e) {
    const { imageData, decoyMessage, secretMessage, decoyPassword, secretPassword } = e.data;

    try {
        // --- Layer 1: Encode Decoy Message ---
        // We encode the decoy message into the original image data.
        const decoyEncodedImageData = encode(imageData, decoyMessage, decoyPassword, DECOY_MARKER);

        // --- Layer 2: Encode Secret Message ---
        // We use the result of the first encoding as the canvas for the second.
        // This hides the secret message "inside" the already-modified image.
        const finalEncodedImageData = encode(decoyEncodedImageData, secretMessage, secretPassword, SECRET_MARKER);

        // Send the final result back to the main thread
        self.postMessage({ encodedImageData: finalEncodedImageData });

    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
