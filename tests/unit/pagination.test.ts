import { buildPagination } from '../../src/utils/pagination';
import { paginationQuerySchema } from '../../src/validation/commonSchemas';

describe('buildPagination', () => {
  it('calculates the number of pages', () => {
    expect(buildPagination(1, 10, 25)).toEqual({ page: 1, limit: 10, total: 25, totalPages: 3 });
  });

  it('returns zero pages when there are no results', () => {
    expect(buildPagination(1, 10, 0)).toEqual({ page: 1, limit: 10, total: 0, totalPages: 0 });
  });
});

describe('paginationQuerySchema', () => {
  it('uses page 1 and limit 10 by default', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 10 });
  });

  it.each([{ page: '0' }, { limit: '0' }, { limit: '101' }, { page: 'abc' }])(
    'rejects %p',
    (query) => {
      expect(paginationQuerySchema.safeParse(query).success).toBe(false);
    },
  );
});
