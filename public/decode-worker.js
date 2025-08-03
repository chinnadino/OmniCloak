self.onmessage = (event) => {
    try {
        const imageData = event.data.imageData;
        const data = imageData.data;
        const END_OF_MESSAGE = "::EOM::";
        let messageBits = [];

        for (let i = 0; i < data.length; i += 4) {
            // Check for the alpha channel, skip if it's fully transparent
            if (data[i + 3] < 255) {
                continue;
            }
            // Extract the last bit from each color channel
            messageBits.push(data[i] & 1);
            messageBits.push(data[i + 1] & 1);
            messageBits.push(data[i + 2] & 1);
        }

        // Convert bits to characters
        let message = "";
        for (let i = 0; i < messageBits.length; i += 8) {
            if (i + 8 > messageBits.length) break;

            const byteBits = messageBits.slice(i, i + 8);
            const byte = byteBits.reduce((acc, bit) => (acc << 1) | bit, 0);
            message += String.fromCharCode(byte);

            // Check for end-of-message marker
            if (message.endsWith(END_OF_MESSAGE)) {
                message = message.slice(0, -END_OF_MESSAGE.length);
                self.postMessage({ message });
                return;
            }
        }
        
        // If loop finishes and no marker was found
        self.postMessage({ message: null });
        
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
