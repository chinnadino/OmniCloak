
// A dedicated web worker for the image steganography encoding process.
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js');

const END_OF_MESSAGE = "//EOM";

self.onmessage = function(event) {
    const { imageData, message, password } = event.data;
    const { data, width, height } = imageData;

    try {
        let messageToEncode = message;

        // If a password is provided, encrypt the message.
        // The result of the encryption is an object, so we stringify it to get the ciphertext.
        if (password) {
            messageToEncode = CryptoJS.AES.encrypt(message, password).toString();
        }

        // Add the End-Of-Message delimiter
        messageToEncode += END_OF_MESSAGE;

        if (messageToEncode.length * 8 > data.length * 3 / 4) {
            throw new Error("Message too long for this image.");
        }

        let messageIndex = 0;
        let charCode = 0;
        
        // Iterate over the pixel data (RGBA)
        for (let i = 0; i < data.length && messageIndex < messageToEncode.length; i += 4) {
            // We can store 1 bit in each of the R, G, B channels. 3 bits per pixel.
            for (let j = 0; j < 3; j++) {
                 if (messageIndex >= messageToEncode.length) break;

                // Get the current character's ASCII code
                charCode = messageToEncode.charCodeAt(messageIndex);

                // Get the next bit of the character code to hide
                // We process 8 bits per character
                const bit = (charCode >> (j * 2)) & 1; // Example of getting bits, can be refined.
                                                      // A more robust method would be to process bit by bit.
                
                // For simplicity, let's process one bit of the char code at a time
                const bitToHide = (messageToEncode.charCodeAt(Math.floor(messageIndex / 8)) >> (messageIndex % 8)) & 1;


                // Clear the least significant bit (LSB) of the color channel
                data[i + j] &= ~1;
                // Set the LSB to our bit
                data[i + j] |= bitToHide;
                
                messageIndex++;
            }
        }

        self.postMessage({ encodedImageData: imageData }, [imageData.data.buffer]);

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
