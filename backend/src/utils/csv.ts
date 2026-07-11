import Papa from 'papaparse';
import { AppError } from './AppError';
import { env } from '../config/env';

export interface ParsedCsv {
  rows: Array<Record<string, string>>;
  fields: string[];
}

/**
 * Parse a CSV buffer/string into header-keyed row objects using PapaParse.
 *
 * Mirrors the frontend parser config so backend and browser agree on shape:
 *   - header row detected automatically,
 *   - auto delimiter detection,
 *   - quoted values, embedded commas and escaped newlines handled by Papa,
 *   - every cell coerced to a trimmed string (no dynamic typing surprises).
 */
export function parseCsv(input: string | Buffer): ParsedCsv {
  const text = typeof input === 'string' ? input : input.toString('utf-8');

  if (!text.trim()) {
    throw AppError.badRequest('The uploaded CSV is empty.');
  }

  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
    transformHeader: (h) => h.trim(),
  });

  // Papa surfaces recoverable issues in `errors`; a total parse failure yields
  // no data at all, which we treat as a hard error.
  if (!result.data || result.data.length === 0) {
    const first = result.errors[0]?.message;
    throw AppError.badRequest(
      first ? `Could not parse CSV: ${first}` : 'The CSV contained no data rows.'
    );
  }

  if (result.data.length > env.MAX_ROWS) {
    throw AppError.badRequest(
      `The CSV has ${result.data.length} rows which exceeds the limit of ${env.MAX_ROWS}.`
    );
  }

  const fields = (result.meta.fields ?? []).map((f) => f.trim());

  const rows: Array<Record<string, string>> = result.data.map((raw) => {
    const row: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) {
      row[key.trim()] = value === null || value === undefined ? '' : String(value).trim();
    }
    return row;
  });

  return { rows, fields };
}
