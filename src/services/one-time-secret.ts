/**
 * @fileoverview A service for creating and revealing one-time secrets.
 *
 * This service manages secrets in memory. It is NOT suitable for a production,
 * multi-server environment as the memory is not shared. For production,
 * this should be replaced with a persistent, shared store like Redis or Firestore.
 */

import {v4 as uuidv4} from 'uuid';

// In-memory store for secrets.
const secretStore = new Map<string, string>();
const EXPIRATION_MS = 3600 * 1000; // 1 hour

/**
 * Creates a secret and returns a unique ID.
 * @param secret The secret message to store.
 * @returns The unique ID for the stored secret.
 */
export function createSecret(secret: string): string {
  const secretId = uuidv4();
  secretStore.set(secretId, secret);

  // Set a timeout to automatically delete the secret if not viewed.
  setTimeout(() => {
    if (secretStore.has(secretId)) {
      secretStore.delete(secretId);
    }
  }, EXPIRATION_MS);

  return secretId;
}

/**
 * Retrieves a secret and immediately deletes it.
 * @param secretId The unique ID of the secret to reveal.
 * @returns The secret message, or null if it doesn't exist or has been viewed.
 */
export function revealSecret(secretId: string): string | null {
  if (secretStore.has(secretId)) {
    const secret = secretStore.get(secretId)!;
    secretStore.delete(secretId); // Atomically get and delete
    return secret;
  }
  return null;
}
