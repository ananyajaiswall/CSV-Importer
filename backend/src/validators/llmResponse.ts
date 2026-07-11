import { z } from 'zod';
import { crmRecordSchema } from '../schemas/crmRecord';

/**
 * Validators for what comes *back* from the LLM.
 *
 * The model is instructed to return a JSON object of the shape
 * `{ "records": CrmRecord[] }`. We validate defensively:
 *   1. accept the wrapped `{ records: [...] }` form (preferred), and
 *   2. tolerate a bare top-level array `[...]` as a fallback,
 * then run every element through the strict CRM schema.
 *
 * If ANY element fails, the whole batch is considered invalid and the caller
 * triggers a retry with exponential backoff.
 */

export const llmRecordsSchema = z.array(crmRecordSchema);

const wrappedSchema = z.object({ records: llmRecordsSchema });

export type LlmMappedRecords = z.infer<typeof llmRecordsSchema>;

/**
 * Parse the raw JSON value returned by the model into a validated CrmRecord[].
 * Throws a ZodError on any mismatch (caught by the retry layer).
 */
export function parseLlmRecords(raw: unknown): LlmMappedRecords {
  if (Array.isArray(raw)) {
    return llmRecordsSchema.parse(raw);
  }
  return wrappedSchema.parse(raw).records;
}
