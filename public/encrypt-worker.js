
// This script runs in a separate thread from the main UI.

/**
 * Derives a key from a password using PBKDF2.
 * @param {string} password - The user's password.
 * @param {Uint8Array} salt - A random salt.
 * @returns {Promise<CryptoKey>} The derived key.
 */
async function deriveKey(password, salt) {
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);
    const keyMaterial = await self.crypto.subtle.importKey(
        'raw',
        passwordBuffer, {
            name: 'PBKDF2'
        },
        false,
        ['deriveKey']
    );
    return self.crypto.subtle.deriveKey({
            name: 'PBKDF2',
            salt: salt,
            iterations: 100000,
            hash: 'SHA-256',
        },
        keyMaterial, {
            name: 'AES-GCM',
            length: 256
        },
        true,
        ['encrypt', 'decrypt']
    );
}

/**
 * Encrypts a file buffer using AES-GCM.
 * @param {ArrayBuffer} fileBuffer - The content of the file to encrypt.
 * @param {string} password - The password to use for encryption.
 * @returns {Promise<Blob>} A blob containing the salt, IV, and encrypted data.
 */
async function encryptFile(fileBuffer, password) {
    const salt = self.crypto.getRandomValues(new Uint8Array(16));
    const iv = self.crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt);

    const encryptedContent = await self.crypto.subtle.encrypt({
            name: 'AES-GCM',
            iv: iv,
        },
        key,
        fileBuffer
    );

    // The final file will be: 16 bytes of salt, 12 bytes of IV, then the encrypted data.
    const encryptedBlob = new Blob([salt, iv, new Uint8Array(encryptedContent)]);
    return encryptedBlob;
}


self.onmessage = async (event) => {
    try {
        const {
            fileBuffer,
            password
        } = event.data;
        if (!fileBuffer || !password) {
            throw new Error('File buffer and password are required.');
        }

        const encryptedBlob = await encryptFile(fileBuffer, password);

        self.postMessage({
            encryptedBlob
        });
    } catch (e) {
        self.postMessage({
            error: e.message
        });
    }
};
