import { buildMovieSearchFilter } from '../../src/services/movieSearchFilter';

describe('buildMovieSearchFilter', () => {
  it('returns an empty filter when no criteria are given', () => {
    expect(buildMovieSearchFilter({})).toEqual({});
  });

  it('matches part of the title, ignoring case', () => {
    expect(buildMovieSearchFilter({ search: 'Dark' })).toEqual({ title: /Dark/i });
  });

  it('matches a whole genre, ignoring case', () => {
    expect(buildMovieSearchFilter({ genre: 'drama' })).toEqual({ genres: /^drama$/i });
  });

  it('matches part of the director and actor names', () => {
    expect(buildMovieSearchFilter({ director: 'nolan', actor: 'bale' })).toEqual({
      director: /nolan/i,
      actors: /bale/i,
    });
  });

  it('matches the exact release year', () => {
    expect(buildMovieSearchFilter({ year: 2008 })).toEqual({ releaseYear: 2008 });
  });

  it('escapes special characters so they are searched literally', () => {
    expect(buildMovieSearchFilter({ search: 'Mission: Impossible (1996)' })).toEqual({
      title: /Mission: Impossible \(1996\)/i,
    });
  });
});
