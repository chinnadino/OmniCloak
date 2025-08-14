// public/encode-worker.js

// IMPORTANT: This worker is NOT processed by Webpack or any bundler.
// It runs directly in the browser and has no access to `import` or `require`.
// All dependencies must be loaded using `importScripts`.

importScripts("https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js");

const SECRET_HEADER = "//SECRET_MESSAGE_BEGIN//";
const AES_KEY_SIZE = 256 / 32; // 256-bit key
const AES_IV_SIZE = 128 / 32;  // 128-bit IV
const PBKDF2_ITERATIONS = 10000;

// --- Helper Functions ---

function getEncryptionKey(password, salt) {
    return CryptoJS.PBKDF2(password, salt, {
        keySize: AES_KEY_SIZE,
        iterations: PBKDF2_ITERATIONS,
    });
}

function textToArrayBuffer(str) {
    const buf = new ArrayBuffer(str.length * 2); // 2 bytes for each char
    const bufView = new Uint16Array(buf);
    for (let i = 0, strLen = str.length; i < strLen; i++) {
        bufView[i] = str.charCodeAt(i);
    }
    return buf;
}

function arrayBufferToText(buffer) {
    return String.fromCharCode.apply(null, new Uint16Array(buffer));
}


// --- Main Logic ---

self.onmessage = (event) => {
    try {
        const {
            imageDataUrl,
            message,
            password,
            fileBuffer
        } = event.data;

        if (imageDataUrl) {
            // SCENARIO 1: Image Steganography (for Image Cloak)
            handleImageSteganography(imageDataUrl, message, password);
        } else if (fileBuffer && message === null) {
            // SCENARIO 2: Full File Encryption (for File Cryptor)
            handleFullFileEncryption(fileBuffer, password);
        } else if (fileBuffer && message) {
            // SCENARIO 3: File Cloaking / Appending Message (for File Cloak, Multimodal)
            handleFileCloaking(fileBuffer, message, password);
        } else {
            throw new Error("Invalid worker payload. Must provide imageDataUrl or fileBuffer.");
        }
    } catch (e) {
        self.postMessage({
            error: e.message
        });
    }
};

// --- Handlers for each scenario ---

/**
 * SCENARIO 1: Hides a message in an image's pixel data.
 */
function handleImageSteganography(imageDataUrl, message, password) {
    const canvas = new OffscreenCanvas(1, 1);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error("Could not create OffscreenCanvas context.");
    }

    const img = new Image();
    img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const {
            data
        } = imageData;

        let finalMessage = message;
        if (password) {
            const salt = CryptoJS.lib.WordArray.random(128 / 8);
            const key = getEncryptionKey(password, salt);
            const iv = CryptoJS.lib.WordArray.random(128 / 8);
            const encrypted = CryptoJS.AES.encrypt(message, key, { iv });
            finalMessage = "enc::" + salt.toString() + "::" + iv.toString() + "::" + encrypted.toString();
        }

        const binaryMessage = toBinary(finalMessage);
        const requiredPixels = Math.ceil((binaryMessage.length + 32) / 3);

        if (requiredPixels > data.length / 4) {
            throw new Error(`Message is too long for this image. Max length: ${Math.floor((data.length / 4) * 3 / 8)} bytes.`);
        }

        const binaryLength = binaryMessage.length.toString(2).padStart(32, '0');
        const dataToHide = binaryLength + binaryMessage;

        let dataIndex = 0;
        for (let i = 0; i < dataToHide.length; i++) {
            // Skip the alpha channel
            if ((dataIndex + 1) % 4 === 0) {
                dataIndex++;
            }
            // Modify the LSB
            data[dataIndex] = (data[dataIndex] & 0xFE) | parseInt(dataToHide[i], 2);
            dataIndex++;
        }

        ctx.putImageData(imageData, 0, 0);
        canvas.convertToBlob({
            type: 'image/png'
        }).then(blob => {
            self.postMessage({
                encodedBlob: blob
            });
        });
    };
    img.onerror = () => {
        throw new Error("Failed to load image for encoding.");
    };
    img.src = imageDataUrl;
}

/**
 * SCENARIO 2: Encrypts an entire file.
 */
function handleFullFileEncryption(fileBuffer, password) {
    if (!password) {
        throw new Error("A password is required for full file encryption.");
    }

    const wordArray = CryptoJS.lib.WordArray.create(fileBuffer);
    const salt = CryptoJS.lib.WordArray.random(128 / 8);
    const key = getEncryptionKey(password, salt);
    const iv = CryptoJS.lib.WordArray.random(128 / 8);

    const encrypted = CryptoJS.AES.encrypt(wordArray, key, { iv });

    const saltHex = CryptoJS.enc.Hex.stringify(salt);
    const ivHex = CryptoJS.enc.Hex.stringify(iv);
    const encryptedHex = CryptoJS.enc.Base64.stringify(encrypted.ciphertext);

    const combined = saltHex + ivHex + encryptedHex;
    const combinedBuffer = textToArrayBuffer(combined);

    self.postMessage({
        encodedBlob: new Blob([combinedBuffer])
    });
}

/**
 * SCENARIO 3: Appends a secret message to the end of a file.
 */
function handleFileCloaking(fileBuffer, message, password) {
    let messageToAppend = message;
    if (password) {
        const salt = CryptoJS.lib.WordArray.random(128 / 8);
        const key = getEncryptionKey(password, salt);
        const iv = CryptoJS.lib.WordArray.random(128 / 8);
        const encrypted = CryptoJS.AES.encrypt(message, key, { iv });
        messageToAppend = "enc::" + salt.toString() + "::" + iv.toString() + "::" + encrypted.toString();
    }
    
    const headerBuffer = textToArrayBuffer(SECRET_HEADER);
    const messageBuffer = textToArrayBuffer(messageToAppend);
    const originalFileBlob = new Blob([fileBuffer]);
    
    const finalBlob = new Blob([originalFileBlob, headerBuffer, messageBuffer]);
    
    self.postMessage({
        encodedBlob: finalBlob
    });
}


// Helper for image steganography
function toBinary(string) {
    const codeUnits = new Uint16Array(string.length);
    for (let i = 0; i < codeUnits.length; i++) {
        codeUnits[i] = string.charCodeAt(i);
    }
    let binary = '';
    for (let i = 0; i < codeUnits.length; i++) {
        binary += codeUnits[i].toString(2).padStart(16, '0');
    }
    return binary;
}
