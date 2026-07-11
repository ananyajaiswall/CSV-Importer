import { describe, it, expect } from 'vitest';
import { cleanRowsForLlm } from '../../src/services/payloadCleaner';

describe('cleanRowsForLlm', () => {
  it('removes empty cells from each row', () => {
    const { cleanedRows, removedCells } = cleanRowsForLlm([
      { name: 'Aarav', email: 'a@x.com', phone: '', notes: '   ' },
    ]);
    expect(cleanedRows[0]).toEqual({ name: 'Aarav', email: 'a@x.com' });
    expect(removedCells).toBe(2);
  });

  it('reports columns that are empty across every row', () => {
    const { droppedColumns } = cleanRowsForLlm([
      { name: 'A', unused: '' },
      { name: 'B', unused: '' },
    ]);
    expect(droppedColumns).toEqual(['unused']);
  });

  it('keeps a column that is non-empty in at least one row', () => {
    const { droppedColumns } = cleanRowsForLlm([
      { name: 'A', city: '' },
      { name: 'B', city: 'Pune' },
    ]);
    expect(droppedColumns).not.toContain('city');
  });

  it('handles an empty input gracefully', () => {
    expect(cleanRowsForLlm([])).toEqual({
      cleanedRows: [],
      droppedColumns: [],
      removedCells: 0,
    });
  });
});
