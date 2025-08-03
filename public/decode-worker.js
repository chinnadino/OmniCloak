// public/decode-worker.js
const END_OF_MESSAGE = "::EOM::";

self.onmessage = (event) => {
    try {
        // The event.data.imageData is now an ArrayBuffer
        const data = new Uint8ClampedArray(event.data.imageData);
        let messageBits = "";
        let charBits = "";
        let foundEOM = false;

        for (let i = 0; i < data.length; i++) {
            if ((i + 1) % 4 !== 0) { // Skip alpha channel
                messageBits += (data[i] & 1).toString();
                
                if (messageBits.length % 8 === 0) {
                    charBits = messageBits.slice(-8);
                    const currentChar = String.fromCharCode(parseInt(charBits, 2));
                    
                    if (self.postMessage.toString().endsWith(END_OF_MESSAGE)) {
                        foundEOM = true;
                        break;
                    }
                }
            }
        }
        
        let finalMessage = "";
        for (let i = 0; i < messageBits.length; i += 8) {
            const byte = messageBits.substring(i, i + 8);
            if(byte.length < 8) break;
            finalMessage += String.fromCharCode(parseInt(byte, 2));
            if (finalMessage.endsWith(END_OF_MESSAGE)) {
                finalMessage = finalMessage.slice(0, -END_OF_MESSAGE.length);
                foundEOM = true;
                break;
            }
        }
        
        if (foundEOM) {
            self.postMessage({ message: finalMessage });
        } else {
             // If EOM is not found, it means no valid message was encoded
            self.postMessage({ message: null });
        }

    } catch (e) {
        self.postMessage({ error: e.message });
    }
};

