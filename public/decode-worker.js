
// This script runs in a separate thread from the main UI.
// It receives image data and a password, and attempts to extract and decrypt a hidden message.

const MESSAGE_DELIMITER = '|||||';

// Decrypts a message using AES-GCM.
// Assumes the input is a base64 string containing: salt + iv + ciphertext.
async function decryptMessage(encryptedBase64, password) {
    try {
        const encryptedData = atob(encryptedBase64);
        const salt = encryptedData.slice(0, 16);
        const iv = encryptedData.slice(16, 28);
        const ciphertext = encryptedData.slice(28);

        const textEncoder = new TextEncoder();
        const keyMaterial = await self.crypto.subtle.importKey(
            "raw",
            textEncoder.encode(password),
            { name: "PBKDF2" },
            false,
            ["deriveKey"]
        );

        const key = await self.crypto.subtle.deriveKey(
            {
                name: "PBKDF2",
                salt: textEncoder.encode(salt),
                iterations: 100000,
                hash: "SHA-256",
            },
            keyMaterial,
            { name: "AES-GCM", length: 256 },
            true,
            ["encrypt", "decrypt"]
        );

        const decrypted = await self.crypto.subtle.decrypt(
            { name: "AES-GCM", iv: textEncoder.encode(iv) },
            key,
            textEncoder.encode(ciphertext)
        );

        const textDecoder = new TextDecoder();
        return textDecoder.decode(decrypted);
    } catch (e) {
        console.error("Decryption failed", e);
        throw new Error("Decryption failed. Check password or data integrity.");
    }
}


// Extracts the hidden message from the image data's least significant bits.
function extractMessage(imageData) {
    const data = imageData.data;
    let binaryMessage = '';
    let delimiterIndex = -1;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i].toString(2).padStart(8, '0');
        const g = data[i + 1].toString(2).padStart(8, '0');
        const b = data[i + 2].toString(2).padStart(8, '0');

        binaryMessage += r.slice(-1) + g.slice(-1) + b.slice(-1);

        // Check for the delimiter in the extracted binary stream.
        // This is more efficient than converting the whole binary string to text first.
        if (binaryMessage.length > MESSAGE_DELIMITER.length * 8) {
            let decodedPartial = '';
            for (let j = 0; j < binaryMessage.length; j += 8) {
                const byte = binaryMessage.slice(j, j + 8);
                if (byte.length === 8) {
                    decodedPartial += String.fromCharCode(parseInt(byte, 2));
                }
            }
             delimiterIndex = decodedPartial.indexOf(MESSAGE_DELIMITER);
            if (delimiterIndex !== -1) {
                // Found delimiter, trim the binary message to the correct length
                binaryMessage = binaryMessage.substring(0, delimiterIndex * 8);
                break; // Exit the loop once the full message is found
            }
        }
    }
    
    let message = '';
    for (let i = 0; i < binaryMessage.length; i += 8) {
        const byte = binaryMessage.slice(i, i + 8);
        if (byte.length < 8) continue;
        message += String.fromCharCode(parseInt(byte, 2));
    }
    
    return message;
}


// Listen for messages from the main thread.
self.onmessage = async (event) => {
    const { imageData, password } = event.data;

    try {
        let message = extractMessage(imageData);

        if (message) {
            // Check if the message is likely encrypted (starts with 'enc::')
            if (message.startsWith('enc::')) {
                if (!password) {
                     throw new Error('This message is encrypted. A password is required.');
                }
                const encryptedPart = message.substring(5); // Remove 'enc::' prefix
                message = await decryptMessage(encryptedPart, password);
            }
            // If it doesn't start with 'enc::', it's a plaintext message
            // and no password is required.
        }

        self.postMessage({ message });

    } catch (e) {
        self.postMessage({ error: e.message || 'An unknown error occurred during decoding.' });
    }
};
