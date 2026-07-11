import { describe, it, expect } from 'vitest';
import { formatBytes, formatPhone, cn } from '@/utils/format';
import { validateCsvFile, recordsToCsv } from '@/utils/csvFile';
import type { CrmRecord } from '@/types';

describe('formatBytes', () => {
  it('formats byte sizes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(10 * 1024 * 1024)).toBe('10 MB');
  });
});

describe('formatPhone', () => {
  it('combines country code and number', () => {
    expect(formatPhone('91', '9876543210')).toBe('+91 9876543210');
    expect(formatPhone('', '9876543210')).toBe('9876543210');
    expect(formatPhone('91', '')).toBe('');
  });
});

describe('cn', () => {
  it('joins truthy classes', () => {
    expect(cn('a', false, 'b', null, undefined, 'c')).toBe('a b c');
  });
});

describe('validateCsvFile', () => {
  const makeFile = (name: string, size: number, type = 'text/csv') => {
    const file = new File(['x'], name, { type });
    Object.defineProperty(file, 'size', { value: size });
    return file;
  };

  it('accepts a valid csv', () => {
    expect(validateCsvFile(makeFile('leads.csv', 100))).toBeNull();
  });

  it('rejects a non-csv file', () => {
    expect(validateCsvFile(makeFile('data.json', 100, 'application/json'))).toMatch(/csv/i);
  });

  it('rejects an oversized file', () => {
    expect(validateCsvFile(makeFile('big.csv', 20 * 1024 * 1024))).toMatch(/too large/i);
  });

  it('rejects an empty file', () => {
    expect(validateCsvFile(makeFile('empty.csv', 0))).toMatch(/empty/i);
  });
});

describe('recordsToCsv', () => {
  it('serializes records and escapes special characters', () => {
    const records = [
      { name: 'A, B', email: 'a@b.com', description: 'line1\nline2' } as unknown as CrmRecord,
    ];
    const csv = recordsToCsv(records);
    expect(csv).toContain('"A, B"');
    expect(csv).toContain('"line1\nline2"');
  });

  it('returns empty string for no records', () => {
    expect(recordsToCsv([])).toBe('');
  });
});
