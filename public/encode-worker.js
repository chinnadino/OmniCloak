
// This script runs in a separate thread from the main UI.
// It receives image data, a message, and an optional password, 
// then encodes the message into the image's pixel data.

const MESSAGE_DELIMITER = '|||||';

// Encrypts a message using AES-GCM.
// The salt and IV are generated randomly and prepended to the ciphertext.
// The result is a single base64 string for easy storage.
async function encryptMessage(message, password) {
    const textEncoder = new TextEncoder();
    const salt = self.crypto.getRandomValues(new Uint8Array(16));
    const iv = self.crypto.getRandomValues(new Uint8Array(12));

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
            salt: salt,
            iterations: 100000,
            hash: "SHA-256",
        },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
    );

    const encrypted = await self.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        textEncoder.encode(message)
    );

    const encryptedData = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
    encryptedData.set(salt, 0);
    encryptedData.set(iv, salt.length);
    encryptedData.set(new Uint8Array(encrypted), salt.length + iv.length);

    // btoa expects a string, so we convert byte array to string of chars
    const base64String = btoa(String.fromCharCode.apply(null, encryptedData));
    return `enc::${base64String}`; // Prefix to indicate encryption
}


// Converts a string message into a binary string (e.g., "a" -> "01100001").
function messageToBinary(message) {
    let binary = '';
    for (let i = 0; i < message.length; i++) {
        binary += message[i].charCodeAt(0).toString(2).padStart(8, '0');
    }
    return binary;
}


// Hides the binary message within the least significant bits of the image data.
function embedMessage(imageData, binaryMessage) {
    const data = imageData.data;
    const capacity = data.length / 4 * 3; // 3 bits per pixel (in R,G,B)

    if (binaryMessage.length > capacity) {
        throw new Error('Message is too long to be hidden in this image.');
    }
    
    let bitIndex = 0;
    for (let i = 0; i < data.length; i += 4) {
        if (bitIndex < binaryMessage.length) {
            // Red channel
            let r = data[i].toString(2).padStart(8, '0');
            data[i] = parseInt(r.slice(0, -1) + binaryMessage[bitIndex], 2);
            bitIndex++;
        }
        if (bitIndex < binaryMessage.length) {
            // Green channel
            let g = data[i + 1].toString(2).padStart(8, '0');
            data[i + 1] = parseInt(g.slice(0, -1) + binaryMessage[bitIndex], 2);
            bitIndex++;
        }
        if (bitIndex < binaryMessage.length) {
             // Blue channel
            let b = data[i + 2].toString(2).padStart(8, '0');
            data[i + 2] = parseInt(b.slice(0, -1) + binaryMessage[bitIndex], 2);
            bitIndex++;
        }
        if (bitIndex >= binaryMessage.length) {
            break; // Stop when the entire message is embedded.
        }
    }
    return imageData;
}


// Listen for messages from the main thread.
self.onmessage = async (event) => {
    let { imageData, message, password } = event.data;
    
    try {
        // If a password is provided, encrypt the message first.
        if (password) {
            message = await encryptMessage(message, password);
        }

        // Add a delimiter to know where the message ends.
        const messageWithDelimiter = message + MESSAGE_DELIMITER;
        const binaryMessage = messageToBinary(messageWithDelimiter);

        const newImageData = embedMessage(imageData, binaryMessage);

        self.postMessage({ imageData: newImageData }, [newImageData.data.buffer]);
    } catch (e) {
        self.postMessage({ error: e.message || 'An unknown error occurred during encoding.' });
    }
};
