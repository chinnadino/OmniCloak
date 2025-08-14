
// This script runs in a separate thread from the main UI.

/**
 * Derives a key from a password using PBKDF2.
 * @param {string} password - The user's password.
 * @param {Uint8Array} salt - The salt extracted from the encrypted file.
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
 * Decrypts a file buffer using AES-GCM.
 * @param {ArrayBuffer} encryptedFileBuffer - The content of the encrypted file.
 * @param {string} password - The password to use for decryption.
 * @returns {Promise<Blob>} A blob containing the decrypted file data.
 */
async function decryptFile(encryptedFileBuffer, password) {
    const salt = new Uint8Array(encryptedFileBuffer.slice(0, 16));
    const iv = new Uint8Array(encryptedFileBuffer.slice(16, 28));
    const data = new Uint8Array(encryptedFileBuffer.slice(28));

    const key = await deriveKey(password, salt);

    try {
        const decryptedContent = await self.crypto.subtle.decrypt({
                name: 'AES-GCM',
                iv: iv,
            },
            key,
            data
        );
        return new Blob([decryptedContent]);
    } catch (e) {
        throw new Error('Decryption failed. Check the password or file integrity.');
    }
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

        const decryptedBlob = await decryptFile(fileBuffer, password);

        self.postMessage({
            decryptedBlob
        });
    } catch (e) {
        self.postMessage({
            error: e.message
        });
    }
};
