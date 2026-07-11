/**
 * Shared frontend types. The CRM shape mirrors the backend contract exactly so
 * the preview and summary components are fully type-safe against the API.
 */

export type CrmStatus =
  | ''
  | 'GOOD_LEAD_FOLLOW_UP'
  | 'DID_NOT_CONNECT'
  | 'BAD_LEAD'
  | 'SALE_DONE';

export type DataSource =
  | ''
  | 'leads_on_demand'
  | 'meridian_tower'
  | 'eden_park'
  | 'varah_swamy'
  | 'sarjapur_plots';

export interface CrmRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: CrmStatus;
  data_source: DataSource;
  crm_note: string;
  possession_time: string;
  description: string;
}

export interface SkippedRecord {
  index: number;
  reason: string;
}

export interface ImportResult {
  importedCount: number;
  skippedCount: number;
  importedRecords: CrmRecord[];
  skippedRecords: SkippedRecord[];
  meta?: {
    totalRows: number;
    provider: string;
    totalBatches: number;
    failedBatches: number;
    droppedColumns: string[];
    processingMs: number;
  };
}

/** A raw parsed CSV row keyed by header. */
export type RawRow = Record<string, string>;

export interface ParsedCsv {
  rows: RawRow[];
  fields: string[];
  fileName: string;
  fileSize: number;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
