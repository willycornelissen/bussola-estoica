import { PHILOSOPHERS } from './philosophers.js';
import { parseQuotesCsv } from './csv.js';

/**
 * Fetches and parses the individual CSV file for a given philosopher.
 * @param {Readonly<{id: string, name: string, csvFile?: string}>} philosopher
 * @param {typeof fetch} [fetchFn]
 * @returns {Promise<readonly {quote: string, author: string, philosopherId: string}[]>}
 */
export async function loadQuotesForPhilosopher(philosopher, fetchFn = fetch) {
  if (!philosopher || typeof philosopher.csvFile !== 'string' || !philosopher.csvFile.trim()) {
    throw new Error('Filósofo selecionado não possui arquivo csvFile configurado.');
  }

  const csvPath = `./${philosopher.csvFile}`;
  const response = await fetchFn(csvPath);
  if (!response.ok) {
    throw new Error(
      `Erro HTTP ${response.status} ao carregar ${philosopher.csvFile}.`
    );
  }

  const csvText = await response.text();
  const parsed = parseQuotesCsv(csvText);
  const matching = parsed.filter((item) => item.philosopherId === philosopher.id);

  if (matching.length === 0) {
    throw new Error(
      `Nenhuma frase válida para ${philosopher.name} encontrada em ${philosopher.csvFile}.`
    );
  }

  return Object.freeze(matching);
}

/**
 * Groups parsed quotes into a frozen dictionary keyed by philosopher ID.
 * @param {readonly {quote: string, author: string, philosopherId: string}[]} quotes
 * @returns {Readonly<Record<string, readonly {quote: string, author: string, philosopherId: string}[]>>}
 */
export function groupQuotesByPhilosopher(quotes) {
  const buckets = Object.fromEntries(
    PHILOSOPHERS.map((philosopher) => [philosopher.id, []])
  );

  for (const item of quotes) {
    if (buckets[item.philosopherId]) {
      buckets[item.philosopherId].push(item);
    }
  }

  const frozenBuckets = {};
  for (const [key, list] of Object.entries(buckets)) {
    frozenBuckets[key] = Object.freeze(list);
  }
  return Object.freeze(frozenBuckets);
}

/**
 * Draws a random unseen quote for a philosopher without mutating input state.
 * Resets the cycle when exhausted while avoiding immediate consecutive repeats.
 * @param {readonly {quote: string, author: string, philosopherId: string}[]} quotesForAuthor
 * @param {ReadonlySet<number>} [seenIndices]
 * @param {number} [lastIndex]
 * @param {() => number} [rng]
 * @returns {{
 *   quote: {quote: string, author: string, philosopherId: string},
 *   index: number,
 *   nextSeenIndices: Set<number>
 * }}
 */
export function drawQuoteForPhilosopher(
  quotesForAuthor,
  seenIndices = new Set(),
  lastIndex = -1,
  rng = Math.random
) {
  if (!Array.isArray(quotesForAuthor) || quotesForAuthor.length === 0) {
    throw new Error('Nenhuma frase disponível para o filósofo selecionado.');
  }

  const validSeen = new Set();
  for (const idx of seenIndices) {
    if (Number.isInteger(idx) && idx >= 0 && idx < quotesForAuthor.length) {
      validSeen.add(idx);
    }
  }

  let available = [];
  for (let i = 0; i < quotesForAuthor.length; i += 1) {
    if (!validSeen.has(i)) {
      available.push(i);
    }
  }

  let nextSeenIndices = validSeen;
  if (available.length === 0) {
    nextSeenIndices = new Set();
    for (let i = 0; i < quotesForAuthor.length; i += 1) {
      if (quotesForAuthor.length === 1 || i !== lastIndex) {
        available.push(i);
      }
    }
  }

  const pickedPos = Math.min(
    available.length - 1,
    Math.floor(rng() * available.length)
  );
  const index = available[pickedPos];
  nextSeenIndices.add(index);

  return {
    quote: quotesForAuthor[index],
    index,
    nextSeenIndices,
  };
}
