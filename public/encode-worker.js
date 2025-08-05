// public/encode-worker.js
self.onmessage = (event) => {
    try {
        const { imageData, message } = event.data;
        if (!imageData || typeof message === 'undefined') {
            throw new Error('Invalid data received by worker.');
        }

        const data = imageData.data;
        const msgBin = message.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');
        const msgLenBin = msgBin.length.toString(2).padStart(32, '0');
        const totalBin = msgLenBin + msgBin;

        const capacity = Math.floor(data.length / 4 * 3);
        if (totalBin.length > capacity) {
            throw new Error(`Message too long for this image. Max bits: ${capacity}, required: ${totalBin.length}`);
        }
        
        let dataIndex = 0;
        for (let i = 0; i < totalBin.length; i++) {
            // Skip alpha channel
            if ((dataIndex + 1) % 4 === 0) {
                dataIndex++;
            }
            if (dataIndex >= data.length) {
                throw new Error("Ran out of space in image data during encoding.");
            }

            const bit = parseInt(totalBin[i], 10);
            
            // Clear the LSB and set it to the new bit
            data[dataIndex] = (data[dataIndex] & 0xFE) | bit;
            dataIndex++;
        }

        self.postMessage({ imageData }, [imageData.data.buffer]);
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};

    