import { changeRoleSchema } from '../../src/validation/userSchemas';

describe('changeRoleSchema', () => {
  it.each(['user', 'admin'])('accepts the role %s', (role) => {
    expect(changeRoleSchema.parse({ role })).toEqual({ role });
  });

  it.each(['superuser', '', undefined])('rejects the role %p', (role) => {
    expect(changeRoleSchema.safeParse({ role }).success).toBe(false);
  });
});
