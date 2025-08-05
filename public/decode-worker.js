// public/decode-worker.js
self.onmessage = (event) => {
    try {
        const { imageData } = event.data;
        if (!imageData) {
            throw new Error('Invalid data received by worker.');
        }

        const data = imageData.data;

        // 1. Read the message length (first 32 bits)
        let msgLenBin = "";
        let dataIndex = 0;

        const lengthBits = 32;
        const capacity = Math.floor(data.length / 4 * 3);

        if (capacity < lengthBits) {
             throw new Error("Image is too small to contain any message.");
        }

        for (let i = 0; i < lengthBits; i++) {
             // Skip alpha channel
            if ((dataIndex + 1) % 4 === 0) {
                dataIndex++;
            }
            if (dataIndex >= data.length) {
                throw new Error("Corrupted data: unexpected end of image while reading message length.");
            }
            msgLenBin += (data[dataIndex] & 1).toString();
            dataIndex++;
        }
        
        const msgLen = parseInt(msgLenBin, 2);

        if (isNaN(msgLen) || msgLen <= 0) {
            self.postMessage({ message: "" }); // No message found or invalid length
            return;
        }

        if (capacity < lengthBits + msgLen) {
            throw new Error(`Corrupted data: declared message length (${msgLen} bits) exceeds image capacity (${capacity} bits).`);
        }

        // 2. Read the message
        let msgBin = "";
        for (let i = 0; i < msgLen; i++) {
            // Skip alpha channel
            if ((dataIndex + 1) % 4 === 0) {
                dataIndex++;
            }
            if (dataIndex >= data.length) {
                throw new Error("Corrupted data: unexpected end of image while reading message body.");
            }
            msgBin += (data[dataIndex] & 1).toString();
            dataIndex++;
        }

        // Convert binary string to characters
        let message = "";
        for (let i = 0; i < msgBin.length; i += 8) {
            const byte = msgBin.slice(i, i + 8);
            if (byte.length === 8) {
                message += String.fromCharCode(parseInt(byte, 2));
            }
        }
        
        self.postMessage({ message });

    } catch (error) {
        self.postMessage({ error: error.message });
    }
};

    