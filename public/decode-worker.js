// public/decode-worker.js
self.onmessage = (event) => {
    const { imageData } = event.data;
    const data = new Uint8ClampedArray(imageData.data.buffer);
    const END_OF_MESSAGE = "::EOM::";

    try {
        let messageBits = "";
        for (let i = 0; i < data.length; i++) {
            if ((i + 1) % 4 !== 0) { // Skip alpha channel
                messageBits += (data[i] & 1);
            }
        }

        let decodedMessage = "";
        for (let i = 0; i < messageBits.length; i += 8) {
            const byte = messageBits.slice(i, i + 8);
            if (byte.length < 8) break; // In case of incomplete byte
            
            decodedMessage += String.fromCharCode(parseInt(byte, 2));

            if (decodedMessage.endsWith(END_OF_MESSAGE)) {
                self.postMessage({ message: decodedMessage.slice(0, -END_OF_MESSAGE.length) });
                return;
            }
        }

        // If EOM marker is not found
        self.postMessage({ message: null });
    } catch(e) {
        self.postMessage({ error: e.message });
    }
};
