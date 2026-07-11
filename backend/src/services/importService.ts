import { performance } from 'node:perf_hooks';
import { logger } from '../utils/logger';
import { contactSkipReason } from '../utils/contact';
import { cleanRowsForLlm } from './payloadCleaner';
import { mapRowsWithAi } from './aiMappingService';
import { type ImportResult, type SkippedRecord } from '../types/import';
import { type CrmRecord } from '../schemas/crmRecord';

/**
 * Orchestrates a full import from raw rows to the final API contract:
 *
 *   raw rows
 *     -> clean (drop empty cells to save tokens)
 *     -> AI map in batches (with retry/backoff + Zod validation)
 *     -> enforce the contact rule (skip if NEITHER email NOR mobile)
 *     -> assemble { importedCount, skippedCount, importedRecords, skippedRecords }
 *
 * Original row indices are preserved end-to-end so every skipped record can be
 * pinpointed back to its source line.
 */
export async function runImport(
  rawRows: Array<Record<string, string>>,
  context: { fileName?: string } = {}
): Promise<ImportResult> {
  const startedAt = performance.now();
  const totalRows = rawRows.length;

  // 1. Cost-optimise the payload the model will see.
  const { cleanedRows, droppedColumns, removedCells } = cleanRowsForLlm(rawRows);

  logger.info(
    { totalRows, droppedColumns: droppedColumns.length, removedCells, file: context.fileName },
    'Starting import'
  );

  // 2. AI mapping (batched, retried, validated).
  const { results, stats } = await mapRowsWithAi(cleanedRows);

  // 3. Apply the business rules and split into imported vs skipped.
  const importedRecords: CrmRecord[] = [];
  const skippedRecords: SkippedRecord[] = [];

  results.forEach((result, index) => {
    if (!result || !result.ok) {
      skippedRecords.push({
        index,
        reason: result?.ok === false ? result.error : 'AI mapping failed for this row',
      });
      return;
    }

    // Core rule: no valid email AND no valid mobile => skip.
    const reason = contactSkipReason(result.record);
    if (reason) {
      skippedRecords.push({ index, reason });
      return;
    }

    importedRecords.push(result.record);
  });

  const processingMs = Math.round(performance.now() - startedAt);

  const outcome: ImportResult = {
    importedCount: importedRecords.length,
    skippedCount: skippedRecords.length,
    importedRecords,
    skippedRecords,
    meta: {
      totalRows,
      provider: stats.provider,
      totalBatches: stats.totalBatches,
      failedBatches: stats.failedBatches,
      droppedColumns,
      processingMs,
    },
  };

  logger.info(
    {
      imported: outcome.importedCount,
      skipped: outcome.skippedCount,
      failedBatches: stats.failedBatches,
      processingMs,
    },
    'Import complete'
  );

  return outcome;
}
