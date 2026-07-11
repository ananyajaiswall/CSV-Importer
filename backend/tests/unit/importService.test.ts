import { describe, it, expect } from 'vitest';
import { runImport } from '../../src/services/importService';

// These tests run against the deterministic `mock` provider (set in
// vitest.config.ts), so they exercise the full pipeline with no network.
describe('runImport (mock provider)', () => {
  it('maps rows and enforces the contact skip rule', async () => {
    const rows: Array<Record<string, string>> = [
      { 'Full Name': 'Aarav', Email: 'aarav@example.com', Phone: '9876543210' },
      { 'Full Name': 'No Contact', Company: 'Ghost Corp' }, // no email/phone -> skipped
    ];

    const result = await runImport(rows);

    expect(result.importedCount).toBe(1);
    expect(result.skippedCount).toBe(1);
    expect(result.importedRecords[0].name).toBe('Aarav');
    expect(result.importedRecords[0].email).toBe('aarav@example.com');
    expect(result.skippedRecords[0]).toEqual({ index: 1, reason: 'Missing email and mobile' });
  });

  it('preserves the original index for skipped rows', async () => {
    const rows: Array<Record<string, string>> = [
      { name: 'Skip Me' }, // index 0 -> skipped
      { name: 'Keep', email: 'keep@x.com' }, // index 1 -> imported
      { name: 'Skip Me Too' }, // index 2 -> skipped
    ];

    const result = await runImport(rows);
    expect(result.skippedRecords.map((s) => s.index)).toEqual([0, 2]);
    expect(result.importedCount).toBe(1);
  });

  it('routes secondary contact info into crm_note', async () => {
    const rows = [
      {
        name: 'Kabir',
        email: 'kabir@example.com',
        phone: '9876543210',
        remark: 'call after 6pm',
      },
    ];
    const result = await runImport(rows);
    expect(result.importedRecords[0].description).toContain('call after 6pm');
  });

  it('maps status and source synonyms to the enum', async () => {
    const rows = [
      { name: 'A', email: 'a@x.com', status: 'Closed Won', source: 'Meridian Tower' },
    ];
    const result = await runImport(rows);
    expect(result.importedRecords[0].crm_status).toBe('SALE_DONE');
    expect(result.importedRecords[0].data_source).toBe('meridian_tower');
  });

  it('returns an all-empty result for zero rows without throwing', async () => {
    const result = await runImport([]);
    expect(result.importedCount).toBe(0);
    expect(result.skippedCount).toBe(0);
  });
});
