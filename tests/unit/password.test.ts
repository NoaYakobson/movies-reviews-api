import { hashPassword, verifyPassword } from '../../src/utils/password';

describe('password utilities', () => {
  it('hashes a password into a different string', async () => {
    const passwordHash = await hashPassword('secret123');
    expect(passwordHash).not.toBe('secret123');
  });

  it('verifies the correct password against its hash', async () => {
    const passwordHash = await hashPassword('secret123');
    await expect(verifyPassword('secret123', passwordHash)).resolves.toBe(true);
  });

  it('rejects a wrong password', async () => {
    const passwordHash = await hashPassword('secret123');
    await expect(verifyPassword('wrong-password', passwordHash)).resolves.toBe(false);
  });
});
