'use client';

import { useMemo } from 'react';
import type { RawRow } from '@/types';
import { VirtualTable, type Column } from './VirtualTable';

interface DataPreviewTableProps {
  fields: string[];
  rows: RawRow[];
  totalRows: number;
}

/**
 * Preview of the raw, un-mapped CSV exactly as parsed in the browser.
 * Uses windowing so thousands of rows render smoothly.
 */
export function DataPreviewTable({ fields, rows, totalRows }: DataPreviewTableProps) {
  const columns = useMemo<Array<Column<RawRow>>>(
    () => [
      {
        key: '__idx',
        header: '#',
        width: 64,
        render: (_row, i) => <span className="text-gray-400">{i + 1}</span>,
      },
      ...fields.map((field) => ({
        key: field,
        header: field || '(unnamed)',
        width: 180,
        render: (row: RawRow) => row[field] || <span className="text-gray-300">—</span>,
      })),
    ],
    [fields]
  );

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-gray-700">
          {fields.length} columns · {totalRows.toLocaleString()} rows
        </span>
        {rows.length < totalRows && (
          <span className="text-xs text-gray-400">
            showing first {rows.length.toLocaleString()}
          </span>
        )}
      </div>
      <VirtualTable columns={columns} rows={rows} emptyMessage="No rows parsed yet." />
    </div>
  );
}
