self.onmessage = (event) => {
    try {
        const { imageData, message, fileType } = event.data;
        const data = imageData.data;
        const END_OF_MESSAGE = "::EOM::";
        const messageToHide = message + END_OF_MESSAGE;

        if ((messageToHide.length * 8) > (data.length * 3 / 4)) {
            throw new Error("Message is too long to be encoded in this image.");
        }

        let bitIndex = 0;
        for (let i = 0; i < messageToHide.length; i++) {
            const charCode = messageToHide.charCodeAt(i);
            for (let j = 7; j >= 0; j--) {
                const bit = (charCode >> j) & 1;
                
                // Find the next available pixel component (R, G, or B)
                while (bitIndex % 4 === 3) {
                  bitIndex++; // Skip alpha channel
                }

                if (bitIndex >= data.length) {
                   throw new Error("Image data exhausted during encoding.");
                }

                data[bitIndex] = (data[bitIndex] & 0xFE) | bit;
                bitIndex++;
            }
        }

        const canvas = new OffscreenCanvas(imageData.width, imageData.height);
        const ctx = canvas.getContext('2d');
        ctx.putImageData(imageData, 0, 0);

        canvas.convertToBlob({ type: fileType }).then(blob => {
            const reader = new FileReader();
            reader.onloadend = () => {
                self.postMessage({ encodedUrl: reader.result });
            };
            reader.readAsDataURL(blob);
        });

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
