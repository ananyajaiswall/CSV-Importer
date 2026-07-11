import { describe, it, expect } from 'vitest';
import { crmRecordSchema, emptyCrmRecord, CRM_FIELD_KEYS } from '../../src/schemas/crmRecord';
import { parseLlmRecords } from '../../src/validators/llmResponse';

describe('crmRecordSchema', () => {
  it('coerces missing fields to empty strings via emptyCrmRecord', () => {
    const record = emptyCrmRecord();
    expect(Object.keys(record).sort()).toEqual([...CRM_FIELD_KEYS].sort());
    expect(Object.values(record).every((v) => v === '')).toBe(true);
  });

  it('normalises crm_status casing and rejects unknown values', () => {
    const ok = crmRecordSchema.parse({ ...emptyCrmRecord(), crm_status: 'sale_done' });
    expect(ok.crm_status).toBe('SALE_DONE');

    expect(() => crmRecordSchema.parse({ ...emptyCrmRecord(), crm_status: 'MAYBE' })).toThrow();
  });

  it('normalises data_source casing and rejects unknown values', () => {
    const ok = crmRecordSchema.parse({ ...emptyCrmRecord(), data_source: 'EDEN_PARK' });
    expect(ok.data_source).toBe('eden_park');

    expect(() =>
      crmRecordSchema.parse({ ...emptyCrmRecord(), data_source: 'unknown_source' })
    ).toThrow();
  });

  it('strips unknown keys the model may hallucinate', () => {
    const parsed = crmRecordSchema.parse({ ...emptyCrmRecord(), hacker: 'x' } as never);
    expect('hacker' in parsed).toBe(false);
  });

  it('coerces numbers to strings', () => {
    const parsed = crmRecordSchema.parse({ ...emptyCrmRecord(), mobile_without_country_code: 9876543210 } as never);
    expect(parsed.mobile_without_country_code).toBe('9876543210');
  });
});

describe('parseLlmRecords', () => {
  it('accepts the wrapped { records: [...] } shape', () => {
    const out = parseLlmRecords({ records: [emptyCrmRecord()] });
    expect(out).toHaveLength(1);
  });

  it('accepts a bare top-level array', () => {
    const out = parseLlmRecords([emptyCrmRecord(), emptyCrmRecord()]);
    expect(out).toHaveLength(2);
  });

  it('throws on a malformed record', () => {
    expect(() => parseLlmRecords({ records: [{ crm_status: 'NOPE' }] })).toThrow();
  });
});
