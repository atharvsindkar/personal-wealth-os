import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from '../src/utils/password.js';

describe('Argon2id Password Security (password.ts)', () => {
  it('hashes password with Argon2id and generates RFC PHC compliant string', async () => {
    const password = 'SuperSecretWealthPassword#2026';
    const hash = await hashPassword(password);

    expect(hash).toMatch(/^\$argon2id\$v=19\$m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/);
  });

  it('successfully verifies correct password', async () => {
    const password = 'CorrectPassword@123';
    const hash = await hashPassword(password);

    const isValid = await verifyPassword(password, hash);
    expect(isValid).toBe(true);
  });

  it('rejects incorrect password', async () => {
    const password = 'CorrectPassword@123';
    const hash = await hashPassword(password);

    const isValid = await verifyPassword('WrongPassword@999', hash);
    expect(isValid).toBe(false);
  });

  it('handles malformed hashes safely without throwing unhandled exceptions', async () => {
    expect(await verifyPassword('password', 'malformed-hash-string')).toBe(false);
    expect(await verifyPassword('password', '$argon2d$v=19$m=65536...')).toBe(false);
  });
});
