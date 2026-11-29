import { loginSchema, registerSchema } from '../../src/validation/authSchemas';

describe('registerSchema', () => {
  const validRegistration = { name: 'Noa', email: 'Noa@Example.com', password: 'secret123' };

  it('accepts a valid registration and normalizes the email', () => {
    const result = registerSchema.parse(validRegistration);
    expect(result.email).toBe('noa@example.com');
  });

  it.each([
    ['name', { ...validRegistration, name: '' }],
    ['email', { ...validRegistration, email: 'not-an-email' }],
    ['password', { ...validRegistration, password: 'short' }],
  ])('rejects an invalid %s', (field, registration) => {
    const result = registerSchema.safeParse(registration);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual([field]);
  });

  it('does not let a user choose a role', () => {
    const result = registerSchema.parse({ ...validRegistration, role: 'admin' });
    expect(result).not.toHaveProperty('role');
  });
});

describe('loginSchema', () => {
  it('requires an email and a password', () => {
    expect(loginSchema.safeParse({ email: 'noa@example.com' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'noa@example.com', password: 'x' }).success).toBe(true);
  });
});
