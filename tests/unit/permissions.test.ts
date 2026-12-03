import { canModifyResource } from '../../src/utils/permissions';

const ownerId = '507f1f77bcf86cd799439011';
const otherUserId = '507f1f77bcf86cd799439022';

describe('canModifyResource', () => {
  it('allows the owner', () => {
    expect(canModifyResource({ id: ownerId, role: 'user' }, ownerId)).toBe(true);
  });

  it('allows an admin who is not the owner', () => {
    expect(canModifyResource({ id: otherUserId, role: 'admin' }, ownerId)).toBe(true);
  });

  it('denies a regular user who is not the owner', () => {
    expect(canModifyResource({ id: otherUserId, role: 'user' }, ownerId)).toBe(false);
  });
});
