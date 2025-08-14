importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";

self.onmessage = async (event) => {
    const { fileBuffer, password } = event.data;

    try {
        if (!fileBuffer) {
            throw new Error("No file data provided.");
        }
        
        const view = new Uint8Array(fileBuffer);
        const fileContentStr = new TextDecoder().decode(view);
        const headerIndex = fileContentStr.lastIndexOf(SECRET_HEADER);

        if (headerIndex === -1) {
            throw new Error("No secret message found in this file.");
        }

        const messagePart = fileContentStr.substring(headerIndex + SECRET_HEADER.length);
        
        if (!messagePart) {
             throw new Error("Found message marker, but the message is empty.");
        }

        let finalMessage = messagePart;
        
        if (password) {
            try {
                const decryptedBytes = CryptoJS.AES.decrypt(messagePart, password);
                const decryptedMessage = decryptedBytes.toString(CryptoJS.enc.Utf8);
                if (decryptedMessage) {
                    finalMessage = decryptedMessage;
                } else {
                    throw new Error("Decryption failed. Please check your password.");
                }
            } catch(e) {
                 throw new Error("Decryption failed. Please check your password.");
            }
        } else {
             try {
                 if (btoa(atob(messagePart)) === messagePart && (messagePart.startsWith("U2FsdGVk") || messagePart.includes("=="))) {
                    throw new Error("This message appears to be encrypted. A password is required for decoding.");
                }
            } catch (e) {
                if (e instanceof Error && e.message.includes("encrypted")) {
                    throw e;
                }
            }
        }
        
        self.postMessage({ message: finalMessage });

    } catch (e) {
        self.postMessage({ error: e instanceof Error ? e.message : 'An unknown decoding error occurred.' });
    }
};
