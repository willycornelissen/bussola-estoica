import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCsv, parseQuotesCsv } from '../src/csv.js';
import {
  PHILOSOPHERS,
  findPhilosopherByAuthor,
  normalizeAuthorName,
} from '../src/philosophers.js';

describe('normalizeAuthorName & findPhilosopherByAuthor', () => {
  it('normalizes canonical and alias spellings including Zennão and Zenão de Cítio', () => {
    assert.equal(normalizeAuthorName('  Marco Aurélio  '), 'marco aurelio');
    assert.equal(normalizeAuthorName('Epíteto'), 'epiteto');
    assert.equal(normalizeAuthorName('Sêneca'), 'seneca');
    assert.equal(normalizeAuthorName('Zenão'), 'zenao');
    assert.equal(normalizeAuthorName('Zennão'), 'zenao');
    assert.equal(normalizeAuthorName('Zenão de Cítio'), 'zenao');
    assert.equal(normalizeAuthorName('Zenon'), 'zenao');
    assert.equal(normalizeAuthorName('Zenon de Cítio'), 'zenao');

    assert.equal(findPhilosopherByAuthor('Marco Aurélio')?.id, 'marco-aurelio');
    assert.equal(findPhilosopherByAuthor('Epíteto')?.id, 'epiteto');
    assert.equal(findPhilosopherByAuthor('Sêneca')?.id, 'seneca');
    assert.equal(findPhilosopherByAuthor('Zenão')?.id, 'zenao');
    assert.equal(findPhilosopherByAuthor('Zennão')?.id, 'zenao');
    assert.equal(findPhilosopherByAuthor('Zenão de Cítio')?.id, 'zenao');
    assert.equal(findPhilosopherByAuthor('Zenon')?.id, 'zenao');
    assert.equal(findPhilosopherByAuthor('Desconhecido'), null);
  });
});

describe('parseCsv', () => {
  it('parses RFC 4180 fields with quoted commas, escaped quotes, and CRLF', () => {
    const input =
      'frase,autor\r\n' +
      '"O bem-estar é alcançado pouco a pouco, mas não é pouca coisa.",Zenão\r\n' +
      '"Disse ""conhece-te"", sem pressa.",Sêneca\n\n' +
      'Frase simples.,Epíteto\n';

    const rows = parseCsv(input);
    assert.equal(rows.length, 4);
    assert.deepEqual(rows[0], ['frase', 'autor']);
    assert.deepEqual(rows[1], [
      'O bem-estar é alcançado pouco a pouco, mas não é pouca coisa.',
      'Zenão',
    ]);
    assert.deepEqual(rows[2], ['Disse "conhece-te", sem pressa.', 'Sêneca']);
    assert.deepEqual(rows[3], ['Frase simples.', 'Epíteto']);
  });

  it('handles UTF-8 BOM and throws on unclosed quotes', () => {
    const rows = parseCsv('\uFEFFfrase,autor\nTeste,Zenão');
    assert.equal(rows.length, 2);
    assert.deepEqual(rows[0], ['frase', 'autor']);

    assert.throws(() => parseCsv('frase,autor\n"Sem fechar,Zenão'), /aspas/i);
  });
});

describe('parseQuotesCsv', () => {
  it('validates headers and maps quotes to philosopher IDs', () => {
    const quotes = parseQuotesCsv(
      'frase,autor\n"Sofremos mais na imaginação, diz ele.",Sêneca\nTemos duas orelhas.,Zennão'
    );
    assert.equal(quotes.length, 2);
    assert.deepEqual(quotes[0], {
      quote: 'Sofremos mais na imaginação, diz ele.',
      author: 'Sêneca',
      philosopherId: 'seneca',
    });
    assert.deepEqual(quotes[1], {
      quote: 'Temos duas orelhas.',
      author: 'Zenão',
      philosopherId: 'zenao',
    });
  });

  it('throws descriptive errors for empty CSV, invalid header, or zero valid quotes', () => {
    assert.throws(() => parseQuotesCsv(''), /vazio/i);
    assert.throws(() => parseQuotesCsv('texto,filosofo\nOi,Zenão'), /cabeçalho/i);
    assert.throws(() => parseQuotesCsv('frase,autor\nSem autor,Desconhecido'), /nenhuma frase/i);
  });

  it('parses the workspace frases.csv accurately with all 72 quotes across 4 authors', async () => {
    const csvText = await readFile(new URL('../frases.csv', import.meta.url), 'utf8');
    const quotes = parseQuotesCsv(csvText);

    assert.equal(quotes.length, 72);

    const counts = quotes.reduce((acc, item) => {
      acc[item.philosopherId] = (acc[item.philosopherId] ?? 0) + 1;
      return acc;
    }, {});

    assert.equal(counts['zenao'], 7);
    assert.equal(counts['epiteto'], 21);
    assert.equal(counts['seneca'], 24);
    assert.equal(counts['marco-aurelio'], 20);
  });

  it('parses all four individual philosopher CSV files accurately', async () => {
    const expectedCounts = {
      'marco-aurelio': 23,
      epiteto: 27,
      seneca: 27,
      zenao: 22,
    };

    for (const philosopher of PHILOSOPHERS) {
      const csvText = await readFile(
        new URL(`../${philosopher.csvFile}`, import.meta.url),
        'utf8'
      );
      const quotes = parseQuotesCsv(csvText);
      assert.equal(quotes.length, expectedCounts[philosopher.id]);
      assert.ok(
        quotes.every((item) => item.philosopherId === philosopher.id),
        `Every quote in ${philosopher.csvFile} should match ${philosopher.id}`
      );
    }
  });
});
