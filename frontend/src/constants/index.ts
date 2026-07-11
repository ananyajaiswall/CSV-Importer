import type { CrmRecord, CrmStatus } from '@/types';

/** Base URL of the importer backend. Configured at build/deploy time. */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:4000';

/** Hard client-side upload cap, mirrors the backend's 10 MB limit. */
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export const ACCEPTED_FILE_TYPES = {
  'text/csv': ['.csv'],
  'application/vnd.ms-excel': ['.csv'],
  'text/plain': ['.csv'],
} as const;

/** How many parsed rows to render in the preview table (virtualized anyway). */
export const PREVIEW_ROW_LIMIT = 5000;

/** Ordered CRM columns for the mapped-results table. */
export const CRM_COLUMNS: Array<{ key: keyof CrmRecord; label: string }> = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'country_code', label: 'Code' },
  { key: 'mobile_without_country_code', label: 'Mobile' },
  { key: 'company', label: 'Company' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'country', label: 'Country' },
  { key: 'lead_owner', label: 'Owner' },
  { key: 'crm_status', label: 'Status' },
  { key: 'data_source', label: 'Source' },
  { key: 'created_at', label: 'Created' },
  { key: 'possession_time', label: 'Possession' },
  { key: 'crm_note', label: 'Note' },
  { key: 'description', label: 'Description' },
];

/** Tailwind badge classes per CRM status. */
export const STATUS_STYLES: Record<CrmStatus, string> = {
  '': 'bg-gray-100 text-gray-500',
  GOOD_LEAD_FOLLOW_UP: 'bg-blue-100 text-blue-700',
  DID_NOT_CONNECT: 'bg-amber-100 text-amber-700',
  BAD_LEAD: 'bg-rose-100 text-rose-700',
  SALE_DONE: 'bg-emerald-100 text-emerald-700',
};

export const STATUS_LABELS: Record<CrmStatus, string> = {
  '': '—',
  GOOD_LEAD_FOLLOW_UP: 'Follow up',
  DID_NOT_CONNECT: 'No connect',
  BAD_LEAD: 'Bad lead',
  SALE_DONE: 'Sale done',
};
