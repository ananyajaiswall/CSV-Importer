import { z } from 'zod';
import { CRM_STATUS_VALUES } from '../config/crmStatus';
import { DATA_SOURCE_VALUES } from '../config/dataSources';

/**
 * The strict GrowEasy CRM target schema.
 *
 * Every field is a string (the API contract is string-only for portability).
 * Optional/absent values normalise to "" rather than null/undefined so the
 * output shape is perfectly uniform for every record.
 *
 * This schema is the single source of truth for:
 *   - the shape the LLM is instructed to produce,
 *   - the runtime validation of what the LLM actually returned,
 *   - the TypeScript type used across services and controllers.
 */

/** Coerce anything the model might emit (number, null) into a trimmed string. */
const looseString = z
  .union([z.string(), z.number(), z.boolean(), z.null(), z.undefined()])
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()));

const crmStatusSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v) => (v ?? '').toString().trim().toUpperCase())
  .pipe(z.enum(['', ...CRM_STATUS_VALUES]));

const dataSourceSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v) => (v ?? '').toString().trim().toLowerCase())
  .pipe(z.enum(DATA_SOURCE_VALUES));

export const crmRecordSchema = z
  .object({
    created_at: looseString,
    name: looseString,
    email: looseString,
    country_code: looseString,
    mobile_without_country_code: looseString,
    company: looseString,
    city: looseString,
    state: looseString,
    country: looseString,
    lead_owner: looseString,
    crm_status: crmStatusSchema,
    data_source: dataSourceSchema,
    crm_note: looseString,
    possession_time: looseString,
    description: looseString,
  })
  // Unknown keys the model may hallucinate are dropped, keeping the record clean.
  .strip();

export type CrmRecord = z.infer<typeof crmRecordSchema>;

/** The ordered list of CRM keys — handy for docs, prompts and empty templates. */
export const CRM_FIELD_KEYS = Object.keys(crmRecordSchema.shape) as Array<
  keyof CrmRecord
>;

/** A fully-empty CRM record used as a safe fallback / template. */
export function emptyCrmRecord(): CrmRecord {
  return CRM_FIELD_KEYS.reduce((acc, key) => {
    acc[key] = '';
    return acc;
  }, {} as Record<keyof CrmRecord, string>) as CrmRecord;
}
