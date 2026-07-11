import { type CrmRecord } from '../schemas/crmRecord';

/** A single skipped source row with its original index and human reason. */
export interface SkippedRecord {
  index: number;
  reason: string;
}

/**
 * The exact API contract returned by the import endpoints.
 * Order of keys mirrors the spec for readability of raw responses.
 */
export interface ImportResult {
  importedCount: number;
  skippedCount: number;
  importedRecords: CrmRecord[];
  skippedRecords: SkippedRecord[];
  /** Non-contractual diagnostics; safe to ignore on the client. */
  meta: {
    totalRows: number;
    provider: string;
    totalBatches: number;
    failedBatches: number;
    droppedColumns: string[];
    processingMs: number;
  };
}
