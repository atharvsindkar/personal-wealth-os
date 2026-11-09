import { argon2id } from 'hash-wasm';
import crypto from 'crypto';

/**
 * Standard OWASP Recommended Parameters for Argon2id:
 * - Memory: 64 MB (65536 KB)
 * - Iterations (Time): 3
 * - Parallelism: 1 (or 4)
 * - Hash length: 32 bytes
 * - Salt length: 16 bytes
 */
const MEMORY_SIZE_KB = 65536;
const ITERATIONS = 3;
const PARALLELISM = 1;
const HASH_LENGTH = 32;

export interface HashResult {
  encoded: string;
}

/**
 * Hashes a plaintext password using Argon2id with a secure random salt.
 * Produces an RFC / PHC compatible string:
 * $argon2id$v=19$m=<memory>,t=<iterations>,p=<parallelism>$<saltBase64>$<hashBase64>
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);

  const hashHex = await argon2id({
    password,
    salt,
    parallelism: PARALLELISM,
    iterations: ITERATIONS,
    memorySize: MEMORY_SIZE_KB,
    hashLength: HASH_LENGTH,
    outputType: 'hex',
  });

  const saltB64 = salt.toString('base64').replace(/=+$/, '');
  const hashB64 = Buffer.from(hashHex, 'hex').toString('base64').replace(/=+$/, '');

  return `$argon2id$v=19$m=${MEMORY_SIZE_KB},t=${ITERATIONS},p=${PARALLELISM}$${saltB64}$${hashB64}`;
}

/**
 * Verifies a plaintext password against an Argon2id PHC encoded hash.
 */
export async function verifyPassword(password: string, encodedHash: string): Promise<boolean> {
  try {
    const parts = encodedHash.split('$');
    // Format: ["", "argon2id", "v=19", "m=65536,t=3,p=1", "saltB64", "hashB64"]
    if (parts.length !== 6 || parts[1] !== 'argon2id') {
      return false;
    }

    const paramsStr = parts[3];
    const saltB64 = parts[4];
    const expectedHashB64 = parts[5];

    let memory = MEMORY_SIZE_KB;
    let iterations = ITERATIONS;
    let parallelism = PARALLELISM;

    const paramPairs = paramsStr.split(',');
    for (const pair of paramPairs) {
      const [k, v] = pair.split('=');
      if (k === 'm') memory = parseInt(v, 10);
      if (k === 't') iterations = parseInt(v, 10);
      if (k === 'p') parallelism = parseInt(v, 10);
    }

    const salt = Buffer.from(saltB64, 'base64');
    const expectedHash = Buffer.from(expectedHashB64, 'base64');

    const computedHashHex = await argon2id({
      password,
      salt,
      parallelism,
      iterations,
      memorySize: memory,
      hashLength: expectedHash.length,
      outputType: 'hex',
    });

    const computedHash = Buffer.from(computedHashHex, 'hex');

    // Constant-time comparison to prevent timing attacks
    if (computedHash.length !== expectedHash.length) {
      return false;
    }

    return crypto.timingSafeEqual(computedHash, expectedHash);
  } catch {
    return false;
  }
}
