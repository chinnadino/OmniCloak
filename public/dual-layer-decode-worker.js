// dual-layer-decode-worker.js
importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

// --- Helper Functions ---
function binaryToText(binary) {
    // Ensure the binary string has a length that is a multiple of 8
    const paddedBinary = binary.padEnd(Math.ceil(binary.length / 8) * 8, '0');
    let text = '';
    for (let i = 0; i < paddedBinary.length; i += 8) {
        const byte = paddedBinary.substr(i, 8);
        const charCode = parseInt(byte, 2);
        // Ignore null characters that might result from padding
        if (charCode !== 0) {
            text += String.fromCharCode(charCode);
        }
    }
    return text;
}


function decodeMessage(imageData, providedPassword) {
    const data = imageData.data;
    let binaryString = "";

    for (let i = 0; i < data.length; i++) {
        if ((i + 1) % 4 !== 0) { // Skip alpha channel
            binaryString += (data[i] & 1).toString();
        }
    }
    
    const textRepresentation = binaryToText(binaryString);

    const passStartMarker = "[PASS]";
    const passEndMarker = "[END_PASS]";
    const msgStartMarker = "[SECRET_MSG]";
    const msgEndMarker = "[END_SECRET_MSG]";

    const passStartIndex = textRepresentation.indexOf(passStartMarker);
    if (passStartIndex === -1) throw new Error("Password marker not found.");
    
    const passEndIndex = textRepresentation.indexOf(passEndMarker, passStartIndex);
    if (passEndIndex === -1) throw new Error("Password terminator not found.");

    const embeddedPassword = textRepresentation.substring(passStartIndex + passStartMarker.length, passEndIndex);
    
    if (embeddedPassword !== providedPassword) {
        throw new Error("Incorrect password.");
    }
    
    const msgStartIndex = textRepresentation.indexOf(msgStartMarker, passEndIndex);
    if (msgStartIndex === -1) throw new Error("Secret message marker not found.");
    
    const msgEndIndex = textRepresentation.indexOf(msgEndMarker, msgStartIndex);
    if (msgEndIndex === -1) throw new Error("Secret message terminator not found.");
    
    let message = textRepresentation.substring(msgStartIndex + msgStartMarker.length, msgEndIndex);
    
    // Decrypt if a password was used
    if (embeddedPassword) {
        try {
            const bytes = CryptoJS.AES.decrypt(message, embeddedPassword);
            const decryptedMessage = bytes.toString(CryptoJS.enc.Utf8);
            if (!decryptedMessage) {
                throw new Error("Decryption failed. The message may be corrupt or the password is wrong.");
            }
            message = decryptedMessage;
        } catch (e) {
             throw new Error("Decryption failed. The message may be corrupt or the password is wrong.");
        }
    }

    return message;
}

self.onmessage = function(e) {
    try {
        const { imageData, password } = e.data;
        const message = decodeMessage(imageData, password);
        self.postMessage({ message });
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
