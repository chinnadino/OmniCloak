// Simple LSB steganography encoding worker

const END_OF_MESSAGE = "::EOM::";

self.onmessage = function (event) {
    try {
        const { imageData, message, fileType } = event.data;
        const { data } = imageData;
        const messageWithEOM = message + END_OF_MESSAGE;

        if (messageWithEOM.length * 8 > (data.length / 4) * 3) {
            throw new Error("Message is too long for this image.");
        }

        let messageIndex = 0;
        let bitIndex = 0;

        for (let i = 0; i < data.length; i += 4) {
            // We can only use the RGB channels, Alpha is often manipulated by browsers
            for (let j = 0; j < 3; j++) {
                const pixelIndex = i + j;
                if (messageIndex < messageWithEOM.length) {
                    const charCode = messageWithEOM.charCodeAt(messageIndex);
                    
                    // Get the bit we need to hide
                    const bit = (charCode >> bitIndex) & 1;

                    // Set the least significant bit of the pixel component
                    data[pixelIndex] = (data[pixelIndex] & 0xFE) | bit;

                    bitIndex++;

                    if (bitIndex === 8) {
                        bitIndex = 0;
                        messageIndex++;
                    }
                } else {
                    // Once the message is encoded, we're done with this loop
                    break;
                }
            }
             if (messageIndex >= messageWithEOM.length) {
                break;
            }
        }

        const canvas = new OffscreenCanvas(imageData.width, imageData.height);
        const ctx = canvas.getContext('2d');
        ctx.putImageData(imageData, 0, 0);

        canvas.convertToBlob({ type: fileType }).then(blob => {
            const reader = new FileReader();
            reader.onload = function(e) {
                self.postMessage({ encodedUrl: e.target.result });
            };
            reader.readAsDataURL(blob);
        });

    } catch (e) {
        self.postMessage({ error: e.message || "An unknown error occurred during encoding." });
    }
};
