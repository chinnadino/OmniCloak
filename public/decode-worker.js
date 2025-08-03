// Simple LSB steganography decoding worker

const END_OF_MESSAGE = "::EOM::";

self.onmessage = function (event) {
    try {
        const { imageData } = event.data;
        const { data } = imageData;
        const binaryMessage = [];
        let bitIndex = 0;
        let charCode = 0;

        for (let i = 0; i < data.length; i += 4) {
             // We can only use the RGB channels, Alpha is often manipulated by browsers
            for (let j = 0; j < 3; j++) {
                const pixelIndex = i + j;

                // Extract the least significant bit (LSB)
                const lsb = data[pixelIndex] & 1;
                
                // Add the bit to the current character code
                charCode |= (lsb << bitIndex);
                bitIndex++;

                // If we have a full character (8 bits), process it
                if (bitIndex === 8) {
                    binaryMessage.push(charCode);
                    
                    // Check for End-Of-Message marker
                    const last7Chars = binaryMessage.slice(-7).map(c => String.fromCharCode(c)).join('');
                    if (last7Chars === END_OF_MESSAGE) {
                        const message = binaryMessage.slice(0, -7).map(c => String.fromCharCode(c)).join('');
                        self.postMessage({ message });
                        return; // Done
                    }
                    
                    // Reset for the next character
                    bitIndex = 0;
                    charCode = 0;
                }
            }
        }
        
        // If we reach here, no EOM marker was found
        self.postMessage({ message: null });

    } catch (e) {
        self.postMessage({ error: e.message || "An unknown error occurred during decoding." });
    }
};
