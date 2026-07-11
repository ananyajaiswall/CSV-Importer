import { describe, it, expect } from 'vitest';
import { parseCsv } from '../../src/utils/csv';

describe('parseCsv', () => {
  it('parses headers and rows, trimming whitespace', () => {
    const csv = 'Name , Email\n Aarav , aarav@example.com \n';
    const { rows, fields } = parseCsv(csv);
    expect(fields).toEqual(['Name', 'Email']);
    expect(rows[0]).toEqual({ Name: 'Aarav', Email: 'aarav@example.com' });
  });

  it('handles quoted values with embedded commas and newlines', () => {
    const csv = 'Name,Note\n"Diya","Hello, world\nsecond line"\n';
    const { rows } = parseCsv(csv);
    expect(rows[0].Note).toContain('Hello, world');
    expect(rows[0].Note).toContain('second line');
  });

  it('throws on an empty CSV', () => {
    expect(() => parseCsv('   ')).toThrow(/empty/i);
  });
});
