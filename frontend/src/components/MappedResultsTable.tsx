'use client';

import { useMemo } from 'react';
import type { CrmRecord } from '@/types';
import { CRM_COLUMNS } from '@/constants';
import { formatPhone } from '@/utils/format';
import { VirtualTable, type Column } from './VirtualTable';
import { StatusBadge, SourceBadge } from './StatusBadge';

/** The AI-mapped, GrowEasy-schema records ready for import. */
export function MappedResultsTable({ records }: { records: CrmRecord[] }) {
  const columns = useMemo<Array<Column<CrmRecord>>>(() => {
    return [
      {
        key: '__idx',
        header: '#',
        width: 56,
        render: (_r, i) => <span className="text-gray-400">{i + 1}</span>,
      },
      ...CRM_COLUMNS.map((col): Column<CrmRecord> => {
        if (col.key === 'crm_status') {
          return {
            key: col.key,
            header: col.label,
            width: 120,
            render: (r) => <StatusBadge status={r.crm_status} />,
          };
        }
        if (col.key === 'data_source') {
          return {
            key: col.key,
            header: col.label,
            width: 140,
            render: (r) => <SourceBadge source={r.data_source} />,
          };
        }
        if (col.key === 'mobile_without_country_code') {
          return {
            key: col.key,
            header: 'Mobile',
            width: 160,
            render: (r) =>
              formatPhone(r.country_code, r.mobile_without_country_code) || (
                <span className="text-gray-300">—</span>
              ),
          };
        }
        if (col.key === 'country_code') {
          // Folded into the Mobile column above.
          return {
            key: 'country_code',
            header: 'Code',
            width: 70,
            render: (r) => r.country_code || <span className="text-gray-300">—</span>,
          };
        }
        const width =
          col.key === 'description' || col.key === 'crm_note'
            ? 260
            : col.key === 'email'
              ? 220
              : 150;
        return {
          key: col.key,
          header: col.label,
          width,
          render: (r) => r[col.key] || <span className="text-gray-300">—</span>,
        };
      }),
    ];
  }, []);

  return (
    <VirtualTable
      columns={columns}
      rows={records}
      height={460}
      emptyMessage="No records were imported."
    />
  );
}
