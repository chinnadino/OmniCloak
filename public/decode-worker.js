// public/decode-worker.js

const EOM_MARKER = "::EOM::";

function fromBinary(binary) {
    let str = '';
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.slice(i, i + 8);
        if (byte.length === 8) {
            str += String.fromCharCode(parseInt(byte, 2));
        }
    }
    return str;
}


self.onmessage = function(event) {
    try {
        const { imageData } = event.data;
        const data = imageData.data;
        let binaryMessage = '';

        for (let i = 0; i < data.length; i++) {
             if ((i + 1) % 4 !== 0) { // Skip alpha channel
                binaryMessage += (data[i] & 1).toString();
             }
        }
        
        const decodedText = fromBinary(binaryMessage);
        const eomIndex = decodedText.indexOf(EOM_MARKER);

        if (eomIndex !== -1) {
            const message = decodedText.substring(0, eomIndex);
            self.postMessage({ message });
        } else {
            self.postMessage({ message: null }); // No message found
        }
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
