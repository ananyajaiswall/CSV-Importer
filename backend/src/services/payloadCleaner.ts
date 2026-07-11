/**
 * Cost-optimisation: shrink the payload we send to the LLM.
 *
 * For each row we drop keys whose value is empty/whitespace, so the model only
 * ever sees columns that actually carry data. Across a wide, sparse CSV this
 * removes a large fraction of tokens with zero information loss.
 */

export interface CleanResult {
  /** Rows with empty cells removed. */
  cleanedRows: Array<Record<string, string>>;
  /** Header keys that were empty in EVERY row (fully removed globally). */
  droppedColumns: string[];
  /** Rough token-saving signal for logging. */
  removedCells: number;
}

export function cleanRowsForLlm(
  rows: Array<Record<string, string>>
): CleanResult {
  if (rows.length === 0) {
    return { cleanedRows: [], droppedColumns: [], removedCells: 0 };
  }

  // First pass: which columns are non-empty in at least one row?
  const allKeys = new Set<string>();
  const nonEmptyKeys = new Set<string>();

  for (const row of rows) {
    for (const [key, value] of Object.entries(row)) {
      allKeys.add(key);
      if (value != null && String(value).trim() !== '') {
        nonEmptyKeys.add(key);
      }
    }
  }

  const droppedColumns = [...allKeys].filter((k) => !nonEmptyKeys.has(k));

  // Second pass: build slimmed rows containing only non-empty cells.
  let removedCells = 0;
  const cleanedRows = rows.map((row) => {
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(row)) {
      const v = value == null ? '' : String(value).trim();
      if (v === '') {
        removedCells += 1;
        continue;
      }
      out[key] = v;
    }
    return out;
  });

  return { cleanedRows, droppedColumns, removedCells };
}
