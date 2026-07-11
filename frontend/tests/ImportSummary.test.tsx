import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ImportSummary } from '@/components/ImportSummary';
import type { ImportResult } from '@/types';

const emptyRecord = {
  created_at: '',
  name: 'Aarav',
  email: 'aarav@example.com',
  country_code: '91',
  mobile_without_country_code: '9876543210',
  company: '',
  city: '',
  state: '',
  country: '',
  lead_owner: '',
  crm_status: 'GOOD_LEAD_FOLLOW_UP' as const,
  data_source: 'meridian_tower' as const,
  crm_note: '',
  possession_time: '',
  description: '',
};

const result: ImportResult = {
  importedCount: 1,
  skippedCount: 1,
  importedRecords: [emptyRecord],
  skippedRecords: [{ index: 3, reason: 'Missing email and mobile' }],
  meta: {
    totalRows: 2,
    provider: 'mock',
    totalBatches: 1,
    failedBatches: 0,
    droppedColumns: [],
    processingMs: 1200,
  },
};

describe('ImportSummary', () => {
  it('renders imported and skipped counts', () => {
    render(<ImportSummary result={result} fileName="leads" />);
    expect(screen.getByText('Imported')).toBeInTheDocument();
    expect(screen.getByText('Skipped')).toBeInTheDocument();
    expect(screen.getByText('Missing email and mobile')).toBeInTheDocument();
    // Skipped index is shown 1-based.
    expect(screen.getByText('row #4')).toBeInTheDocument();
  });

  it('renders the mapped-records heading and download control', () => {
    // The records table itself is virtualized (no measurable height in jsdom),
    // so we assert on the always-rendered summary chrome around it.
    render(<ImportSummary result={result} fileName="leads" />);
    expect(screen.getByText(/Mapped records \(1\)/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download CSV/i })).toBeInTheDocument();
  });
});
