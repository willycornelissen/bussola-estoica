import { findPhilosopherByAuthor } from './philosophers.js';

/**
 * Parses an RFC 4180 CSV string into rows of string fields.
 * Supports quoted commas, doubled quotes (""), CRLF/LF, and UTF-8 BOM.
 * @param {string} text
 * @returns {string[][]}
 */
export function parseCsv(text) {
  if (typeof text !== 'string') {
    throw new Error('O conteúdo do CSV precisa ser texto.');
  }

  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];

    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      if (field.length === 0) {
        inQuotes = true;
      } else {
        field += ch;
      }
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && clean[i + 1] === '\n') {
        i += 1;
      }
      row.push(field);
      field = '';
      if (row.some((cell) => cell.trim() !== '')) {
        rows.push(row);
      }
      row = [];
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    throw new Error('CSV malformado: aspas abertas sem fechamento.');
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== '')) {
      rows.push(row);
    }
  }

  return rows;
}

/**
 * Parses and validates the stoic quotes CSV content (`frase,autor`).
 * @param {string} csvText
 * @returns {readonly Readonly<{quote: string, author: string, philosopherId: string}>[]}
 */
export function parseQuotesCsv(csvText) {
  const rows = parseCsv(csvText);
  if (rows.length === 0) {
    throw new Error('O arquivo de frases está vazio.');
  }

  const [headerRow, ...dataRows] = rows;
  const headerPhrase = (headerRow[0] ?? '').trim().toLowerCase();
  const headerAuthor = (headerRow[1] ?? '').trim().toLowerCase();

  if (headerPhrase !== 'frase' || headerAuthor !== 'autor') {
    throw new Error('Cabeçalho CSV inválido: esperado "frase,autor".');
  }

  const quotes = [];
  for (const columns of dataRows) {
    const quoteText = (columns[0] ?? '').trim();
    const rawAuthor = (columns[1] ?? '').trim();
    if (!quoteText || !rawAuthor) {
      continue;
    }

    const philosopher = findPhilosopherByAuthor(rawAuthor);
    if (!philosopher) {
      continue;
    }

    quotes.push(
      Object.freeze({
        quote: quoteText,
        author: philosopher.name,
        philosopherId: philosopher.id,
      })
    );
  }

  if (quotes.length === 0) {
    throw new Error('Nenhuma frase válida de filósofo estóico foi encontrada.');
  }

  return Object.freeze(quotes);
}
