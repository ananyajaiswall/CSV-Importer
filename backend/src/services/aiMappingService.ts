import { env } from '../config/env';
import { logger } from '../utils/logger';
import { withRetry } from '../utils/retry';
import { mapWithConcurrency } from '../utils/pool';
import { parseLlmRecords } from '../validators/llmResponse';
import { type CrmRecord } from '../schemas/crmRecord';
import { getLlmClient } from './llmClient';

/**
 * One row's mapping outcome, kept index-aligned with the original input so the
 * caller can always map results back to source rows (and report skip indices).
 */
export type RowMapResult =
  | { ok: true; record: CrmRecord }
  | { ok: false; error: string };

export interface MappingStats {
  totalBatches: number;
  failedBatches: number;
  provider: string;
}

export interface MappingOutcome {
  results: RowMapResult[];
  stats: MappingStats;
}

interface Batch {
  index: number;
  start: number; // global start offset of this batch
  rows: Array<Record<string, string>>;
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

/**
 * Map every cleaned row to a CrmRecord via the configured LLM provider.
 *
 * Pipeline guarantees:
 *   - rows are grouped into BATCH_SIZE batches,
 *   - each batch is validated with Zod; on failure it retries with exponential
 *     backoff (LLM_MAX_RETRIES),
 *   - a batch that still fails after all retries does NOT sink the whole
 *     import: its rows are marked as failed and surface as skipped records,
 *   - results stay perfectly index-aligned with the input.
 */
export async function mapRowsWithAi(
  cleanedRows: Array<Record<string, string>>
): Promise<MappingOutcome> {
  const client = getLlmClient();
  const results: RowMapResult[] = new Array(cleanedRows.length);

  if (cleanedRows.length === 0) {
    return { results, stats: { totalBatches: 0, failedBatches: 0, provider: client.provider } };
  }

  const batches: Batch[] = chunk(cleanedRows, env.BATCH_SIZE).map((rows, index) => ({
    index,
    start: index * env.BATCH_SIZE,
    rows,
  }));

  let failedBatches = 0;

  await mapWithConcurrency(batches, env.LLM_CONCURRENCY, async (batch) => {
    try {
      const records = await withRetry(
        async () => {
          const raw = await client.mapBatch(batch.rows);
          const parsed = parseLlmRecords(raw);
          // Guard against the model dropping/adding rows.
          if (parsed.length !== batch.rows.length) {
            throw new Error(
              `LLM returned ${parsed.length} records for a batch of ${batch.rows.length}`
            );
          }
          return parsed;
        },
        {
          retries: env.LLM_MAX_RETRIES,
          baseMs: env.LLM_RETRY_BASE_MS,
          label: `ai-batch-${batch.index}`,
        }
      );

      records.forEach((record, i) => {
        results[batch.start + i] = { ok: true, record };
      });
    } catch (error) {
      failedBatches += 1;
      const message = error instanceof Error ? error.message : String(error);
      logger.error(
        { batch: batch.index, size: batch.rows.length, err: message },
        'Batch permanently failed after retries; rows will be skipped'
      );
      for (let i = 0; i < batch.rows.length; i += 1) {
        results[batch.start + i] = { ok: false, error: 'AI mapping failed for this batch' };
      }
    }
  });

  return {
    results,
    stats: { totalBatches: batches.length, failedBatches, provider: client.provider },
  };
}
