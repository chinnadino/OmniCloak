// public/decode-worker.js
self.onmessage = function (event) {
    const { imageData } = event.data;
    const data = imageData.data;
    const eom = '::EOM::';
    let decodedMessage = '';
    let charCode = 0;
    let bitCount = 0;

    for (let i = 0; i < data.length; i++) {
        // Skip alpha channel
        if ((i + 1) % 4 === 0) {
            continue;
        }

        const lsb = data[i] & 1;
        charCode = (charCode << 1) | lsb;
        bitCount++;

        if (bitCount === 8) {
            decodedMessage += String.fromCharCode(charCode);
            bitCount = 0;
            charCode = 0;

            if (decodedMessage.endsWith(eom)) {
                self.postMessage({ message: decodedMessage.slice(0, -eom.length) });
                return;
            }
        }
    }

    // If loop finishes and no EOM found
    self.postMessage({ message: null });
};
