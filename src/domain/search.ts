/** Lower case, without accents: "Élodie" and "elodie" are the same search. */
export function normalizeForSearch(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr').trim()
}

/** True when `text` contains `query`, ignoring case and accents. An empty query matches everything. */
export function matchesSearch(text: string, query: string): boolean {
  return normalizeForSearch(text).includes(normalizeForSearch(query))
}
