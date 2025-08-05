// public/encode-worker.js

const EOM_MARKER = "::EOM::";

function toBinary(str) {
    let binary = '';
    for (let i = 0; i < str.length; i++) {
        let charCode = str.charCodeAt(i).toString(2);
        binary += '0'.repeat(8 - charCode.length) + charCode;
    }
    return binary;
}

self.onmessage = function(event) {
    try {
        const { imageData, message, fileType } = event.data;
        const data = imageData.data;
        const binaryMessage = toBinary(message + EOM_MARKER);

        if (binaryMessage.length > data.length / 4 * 3) {
            throw new Error("Message is too long for this image.");
        }

        let dataIndex = 0;
        for (let i = 0; i < binaryMessage.length; i++) {
            // Find the next available color channel (skip alpha)
            while ((dataIndex + 1) % 4 === 0) {
                dataIndex++;
            }

            // Clear the least significant bit of the current color channel
            data[dataIndex] &= 0xFE; 
            
            // Set the least significant bit to the message bit
            data[dataIndex] |= parseInt(binaryMessage[i], 2);
            
            dataIndex++;
        }

        const canvas = new OffscreenCanvas(imageData.width, imageData.height);
        const ctx = canvas.getContext('2d');
        ctx.putImageData(imageData, 0, 0);

        canvas.convertToBlob({ type: fileType }).then(blob => {
            const reader = new FileReader();
            reader.onload = () => {
                self.postMessage({ encodedUrl: reader.result });
            };
            reader.readAsDataURL(blob);
        });

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
