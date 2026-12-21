import { describe, expect, test } from 'bun:test';
import { CARIBBEAN_COUNTRIES, OTHER_COUNTRIES, canonicalCountry } from './countries.ts';

describe('country list', () => {
  test('the Caribbean group leads with Curaçao, Aruba and Bonaire', () => {
    expect(CARIBBEAN_COUNTRIES.slice(0, 3)).toEqual(['Curaçao', 'Aruba', 'Bonaire']);
  });
  test('no country is listed twice', () => {
    const all = [...CARIBBEAN_COUNTRIES, ...OTHER_COUNTRIES];
    expect(new Set(all).size).toBe(all.length);
  });
  test('an older spelling without accents maps to the listed one', () => {
    expect(canonicalCountry('Curacao')).toBe('Curaçao');
    expect(canonicalCountry(' aruba ')).toBe('Aruba');
    expect(canonicalCountry('Atlantis')).toBe('Atlantis');
    expect(canonicalCountry(null)).toBe('');
  });
});
