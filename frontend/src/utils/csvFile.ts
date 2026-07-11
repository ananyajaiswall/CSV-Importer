import { MAX_FILE_SIZE_BYTES } from '@/constants';
import type { CrmRecord, ImportResult } from '@/types';

/** Validate a picked file before parsing. Returns an error string or null. */
export function validateCsvFile(file: File): string | null {
  const isCsv =
    file.name.toLowerCase().endsWith('.csv') ||
    ['text/csv', 'application/vnd.ms-excel', 'text/plain'].includes(file.type);

  if (!isCsv) return 'Please upload a .csv file.';
  if (file.size === 0) return 'The file is empty.';
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large (max ${Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB).`;
  }
  return null;
}

/** Serialize mapped CRM records back to a downloadable CSV string. */
export function recordsToCsv(records: CrmRecord[]): string {
  if (records.length === 0) return '';
  const headers = Object.keys(records[0]) as Array<keyof CrmRecord>;
  const escape = (v: string): string => {
    const needsQuote = /[",\n]/.test(v);
    const escaped = v.replace(/"/g, '""');
    return needsQuote ? `"${escaped}"` : escaped;
  };
  const lines = [
    headers.join(','),
    ...records.map((r) => headers.map((h) => escape(String(r[h] ?? ''))).join(',')),
  ];
  return lines.join('\n');
}

/** Trigger a client-side download of the mapped records as CSV. */
export function downloadResultCsv(result: ImportResult, fileName = 'groweasy-import.csv'): void {
  const csv = recordsToCsv(result.importedRecords);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
