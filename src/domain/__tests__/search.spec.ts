import { matchesSearch, normalizeForSearch } from '../search'

describe('normalizeForSearch', () => {
  it('ignores case, accents and surrounding spaces', () => {
    expect(normalizeForSearch('  Élodie Françoise ')).toBe('elodie francoise')
  })
})

describe('matchesSearch', () => {
  it.each([
    ['Elodie', 'élo', true],
    ['Jérémie', 'JEREM', true],
    ['Patrick', 'tri', true],
    ['Patrick', '', true],
    ['Patrick', 'elodie', false],
  ])('%s matches "%s": %s', (text, query, expected) => {
    expect(matchesSearch(text, query)).toBe(expected)
  })
})
