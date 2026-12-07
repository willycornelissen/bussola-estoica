/**
 * Canonical definitions and author normalization for the four Stoic philosophers.
 */

export const PHILOSOPHERS = Object.freeze([
  Object.freeze({
    id: 'marco-aurelio',
    name: 'Marco Aurélio',
    direction: 'Norte',
    shortDirection: 'N',
    angle: 0,
    csvFile: 'marco-aurelio.csv',
  }),
  Object.freeze({
    id: 'epiteto',
    name: 'Epíteto',
    direction: 'Leste',
    shortDirection: 'L',
    angle: 90,
    csvFile: 'epiteto.csv',
  }),
  Object.freeze({
    id: 'zenao',
    name: 'Zenão',
    direction: 'Sul',
    shortDirection: 'S',
    angle: 180,
    csvFile: 'zenon.csv',
  }),
  Object.freeze({
    id: 'seneca',
    name: 'Sêneca',
    direction: 'Oeste',
    shortDirection: 'O',
    angle: 270,
    csvFile: 'seneca.csv',
  }),
]);

const AUTHOR_ALIASES = Object.freeze({
  zennao: 'zenao',
  'zenao de citio': 'zenao',
  zenon: 'zenao',
  'zenon de citio': 'zenao',
});

const PHILOSOPHER_BY_NORMALIZED_NAME = new Map(
  PHILOSOPHERS.map((philosopher) => [
    normalizeAuthorName(philosopher.name),
    philosopher,
  ])
);

/**
 * Normalizes an author name for accent-insensitive and alias-safe lookup.
 * @param {string} name
 * @returns {string}
 */
export function normalizeAuthorName(name) {
  if (typeof name !== 'string') {
    return '';
  }

  const normalized = name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

  return AUTHOR_ALIASES[normalized] ?? normalized;
}

/**
 * Resolves a philosopher entry from a raw author name or null if unknown.
 * @param {string} authorName
 * @returns {Readonly<{id: string, name: string, direction: string, shortDirection: string, angle: number}> | null}
 */
export function findPhilosopherByAuthor(authorName) {
  const key = normalizeAuthorName(authorName);
  if (!key) {
    return null;
  }
  return PHILOSOPHER_BY_NORMALIZED_NAME.get(key) ?? null;
}
