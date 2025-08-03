// public/encode-worker.js
self.onmessage = (event) => {
    const { imageData, message, fileType } = event.data;
    const data = imageData.data;
    const END_OF_MESSAGE = "::EOM::";
    
    try {
        const messageWithEOM = message + END_OF_MESSAGE;
        let messageBits = '';
        for (let i = 0; i < messageWithEOM.length; i++) {
            messageBits += messageWithEOM.charCodeAt(i).toString(2).padStart(8, '0');
        }

        if (messageBits.length > (data.length / 4) * 3) {
            self.postMessage({ error: "Message is too long for the image." });
            return;
        }
        
        let bitIndex = 0;
        for (let i = 0; i < data.length; i++) {
            if ((i + 1) % 4 !== 0) { // Skip alpha channel
                if (bitIndex < messageBits.length) {
                    data[i] = (data[i] & 0xFE) | parseInt(messageBits[bitIndex], 2);
                    bitIndex++;
                } else {
                    data[i] = (data[i] & 0xFE); 
                }
            }
        }
        
        // We need a canvas to get the data URL
        const canvas = new OffscreenCanvas(imageData.width, imageData.height);
        const ctx = canvas.getContext('2d');
        ctx.putImageData(imageData, 0, 0);

        canvas.convertToBlob({ type: fileType, quality: 1.0 }).then(blob => {
            const reader = new FileReader();
            reader.onloadend = () => {
                self.postMessage({ encodedUrl: reader.result });
            };
            reader.onerror = () => {
                self.postMessage({ error: "Failed to read encoded image blob."});
            };
            reader.readAsDataURL(blob);
        });

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
