
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

const SECRET_MSG_MARKER = "[SECRET_MSG]";
const PASS_MARKER = "[PASS]";
const END_MARKER = "[END]";


// Helper function to convert a binary string to its text representation
const binaryToText = (binary) => {
    const chars = [];
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        if (byte.length === 8) {
            chars.push(String.fromCharCode(parseInt(byte, 2)));
        }
    }
    return chars.join('');
};


const decodeMessage = ({ imageData, password }) => {
    const data = imageData.data;
    let binaryMessage = "";

    // Extract LSBs from the image data
    for (let i = 0; i < data.length; i++) {
        if ((i + 1) % 4 !== 0) { // Skip alpha channel
            binaryMessage += (data[i] & 1).toString();
        }
    }

    const decodedText = binaryToText(binaryMessage);

    // Find the start marker
    const startIndex = decodedText.indexOf(SECRET_MSG_MARKER);
    if (startIndex === -1) {
        throw new Error("Secret message marker not found.");
    }
    
    // Find the end marker
    const endIndex = decodedText.indexOf(END_MARKER, startIndex);
    if (endIndex === -1) {
        throw new Error("Secret message end marker not found.");
    }

    // Extract the payload between markers
    const payload = decodedText.substring(startIndex + SECRET_MSG_MARKER.length, endIndex);
    
    // Check for password marker and if message is encrypted
    const passMarkerIndex = payload.indexOf(PASS_MARKER);
    if (passMarkerIndex === -1) throw new Error("Invalid message format: Password marker missing.");
    
    const isEncrypted = payload[passMarkerIndex + PASS_MARKER.length] === '1';
    const encryptedMessage = payload.substring(passMarkerIndex + PASS_MARKER.length + 1);

    if (isEncrypted) {
        if (!password) {
            throw new Error("Message is encrypted, but no password was provided.");
        }
        try {
            const bytes = CryptoJS.AES.decrypt(encryptedMessage, password);
            const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
            if (!decryptedMessage) {
                throw new Error("Incorrect password.");
            }
            return decryptedMessage;
        } catch (e) {
            throw new Error("Decryption failed. The password may be incorrect.");
        }
    }

    return encryptedMessage; // Return as is if not encrypted
};


self.onmessage = (event) => {
    try {
        const { imageData, password } = event.data;
        const message = decodeMessage({ imageData, password });
        self.postMessage({ message });
    } catch (e) {
        self.postMessage({ error: e.message });
    }
};
