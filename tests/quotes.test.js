import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  drawQuoteForPhilosopher,
  groupQuotesByPhilosopher,
  loadQuotesForPhilosopher,
} from '../src/quotes.js';
import { PHILOSOPHERS } from '../src/philosophers.js';

describe('groupQuotesByPhilosopher', () => {
  it('groups quotes immutably by philosopherId', () => {
    const grouped = groupQuotesByPhilosopher([
      { quote: 'Q1', author: 'Zenão', philosopherId: 'zenao' },
      { quote: 'Q2', author: 'Sêneca', philosopherId: 'seneca' },
      { quote: 'Q3', author: 'Zenão', philosopherId: 'zenao' },
    ]);

    assert.equal(grouped.zenao.length, 2);
    assert.equal(grouped.seneca.length, 1);
    assert.equal(grouped.epiteto.length, 0);
    assert.equal(grouped['marco-aurelio'].length, 0);
    assert.ok(Object.isFrozen(grouped));
    assert.ok(Object.isFrozen(grouped.zenao));
  });
});

describe('drawQuoteForPhilosopher', () => {
  it('throws when the philosopher has no quotes', () => {
    assert.throws(() => drawQuoteForPhilosopher([]), /nenhuma frase/i);
  });

  it('does not repeat quotes within a cycle and does not mutate input seenIndices', () => {
    const pool = [
      { quote: 'A', author: 'Zenão', philosopherId: 'zenao' },
      { quote: 'B', author: 'Zenão', philosopherId: 'zenao' },
      { quote: 'C', author: 'Zenão', philosopherId: 'zenao' },
    ];

    const originalSeen = new Set([0]);
    const draw1 = drawQuoteForPhilosopher(pool, originalSeen, 0, () => 0);
    assert.equal(originalSeen.size, 1);
    assert.equal(draw1.index, 1);
    assert.deepEqual([...draw1.nextSeenIndices], [0, 1]);

    const draw2 = drawQuoteForPhilosopher(pool, draw1.nextSeenIndices, draw1.index, () => 0);
    assert.equal(draw2.index, 2);
    assert.deepEqual([...draw2.nextSeenIndices], [0, 1, 2]);
  });

  it('avoids immediate consecutive repeat when restarting an exhausted cycle', () => {
    const pool = [
      { quote: 'A', author: 'Zenão', philosopherId: 'zenao' },
      { quote: 'B', author: 'Zenão', philosopherId: 'zenao' },
    ];
    const exhausted = new Set([0, 1]);

    const restarted = drawQuoteForPhilosopher(pool, exhausted, 1, () => 0);
    assert.equal(restarted.index, 0);
    assert.equal(restarted.quote.quote, 'A');
    assert.deepEqual([...restarted.nextSeenIndices], [0]);
  });

  it('handles single-quote pools gracefully across repeated draws', () => {
    const pool = [{ quote: 'Única', author: 'Zenão', philosopherId: 'zenao' }];
    const first = drawQuoteForPhilosopher(pool, new Set(), -1, () => 0);
    assert.equal(first.index, 0);

    const second = drawQuoteForPhilosopher(pool, first.nextSeenIndices, 0, () => 0);
    assert.equal(second.index, 0);
    assert.equal(second.quote.quote, 'Única');
    assert.deepEqual([...second.nextSeenIndices], [0]);
  });

  it('ignores stale out-of-bounds indices in seenIndices if CSV shrunk', () => {
    const pool = [
      { quote: 'A', author: 'Epíteto', philosopherId: 'epiteto' },
      { quote: 'B', author: 'Epíteto', philosopherId: 'epiteto' },
    ];
    const staleSeen = new Set([0, 5, 9]);
    const draw = drawQuoteForPhilosopher(pool, staleSeen, 0, () => 0);
    assert.equal(draw.index, 1);
    assert.deepEqual([...draw.nextSeenIndices], [0, 1]);
  });
});

describe('loadQuotesForPhilosopher', () => {
  it('fetches ./marco-aurelio.csv and returns frozen quotes for Marco Aurélio', async () => {
    const requestedUrls = [];
    const mockFetch = async (url) => {
      requestedUrls.push(url);
      return {
        ok: true,
        status: 200,
        async text() {
          return 'frase,autor\n"O impedimento à ação faz avançar a ação.",Marco Aurélio';
        },
      };
    };

    const marco = PHILOSOPHERS.find((p) => p.id === 'marco-aurelio');
    const quotes = await loadQuotesForPhilosopher(marco, mockFetch);

    assert.deepEqual(requestedUrls, ['./marco-aurelio.csv']);
    assert.equal(quotes.length, 1);
    assert.equal(quotes[0].philosopherId, 'marco-aurelio');
    assert.ok(Object.isFrozen(quotes));
  });

  it('fetches ./zenon.csv and resolves Zenão de Cítio quotes', async () => {
    const requestedUrls = [];
    const mockFetch = async (url) => {
      requestedUrls.push(url);
      return {
        ok: true,
        status: 200,
        async text() {
          return 'frase,autor\nA felicidade consiste em um bom fluxo de vida.,Zenão de Cítio';
        },
      };
    };

    const zenao = PHILOSOPHERS.find((p) => p.id === 'zenao');
    const quotes = await loadQuotesForPhilosopher(zenao, mockFetch);

    assert.deepEqual(requestedUrls, ['./zenon.csv']);
    assert.equal(quotes.length, 1);
    assert.equal(quotes[0].philosopherId, 'zenao');
  });

  it('throws descriptive error on HTTP 404 or missing csvFile', async () => {
    const seneca = PHILOSOPHERS.find((p) => p.id === 'seneca');
    await assert.rejects(
      () =>
        loadQuotesForPhilosopher(seneca, async () => ({
          ok: false,
          status: 404,
        })),
      /404.*seneca\.csv/i
    );

    await assert.rejects(
      () => loadQuotesForPhilosopher({ id: 'marco-aurelio' }, async () => ({})),
      /csvFile/i
    );
  });

  it('throws descriptive error when CSV has no quotes matching the selected philosopher', async () => {
    const epiteto = PHILOSOPHERS.find((p) => p.id === 'epiteto');
    await assert.rejects(
      () =>
        loadQuotesForPhilosopher(epiteto, async () => ({
          ok: true,
          status: 200,
          async text() {
            return 'frase,autor\nSofremos mais na imaginação.,Sêneca';
          },
        })),
      /epiteto\.csv/i
    );
  });
});
