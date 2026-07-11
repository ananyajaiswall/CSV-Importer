'use client';

import { CheckCircle2, SkipForward, Download, Layers, Clock } from 'lucide-react';
import type { ImportResult } from '@/types';
import { downloadResultCsv } from '@/utils/csvFile';
import { formatNumber, cn } from '@/utils/format';
import { MappedResultsTable } from './MappedResultsTable';

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: 'green' | 'amber' | 'gray';
}) {
  const tones = {
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-700 ring-amber-100',
    gray: 'bg-gray-50 text-gray-700 ring-gray-100',
  } as const;
  return (
    <div className={cn('flex items-center gap-3 rounded-xl p-4 ring-1', tones[tone])}>
      <div className="shrink-0">{icon}</div>
      <div>
        <div className="text-2xl font-semibold leading-none">{value}</div>
        <div className="mt-1 text-xs font-medium opacity-80">{label}</div>
      </div>
    </div>
  );
}

export function ImportSummary({
  result,
  fileName,
}: {
  result: ImportResult;
  fileName: string;
}) {
  const { importedCount, skippedCount, skippedRecords, meta } = result;

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          icon={<CheckCircle2 className="h-7 w-7" />}
          label="Imported"
          value={formatNumber(importedCount)}
          tone="green"
        />
        <StatCard
          icon={<SkipForward className="h-7 w-7" />}
          label="Skipped"
          value={formatNumber(skippedCount)}
          tone="amber"
        />
        <StatCard
          icon={<Layers className="h-7 w-7" />}
          label="Total rows"
          value={formatNumber(meta?.totalRows ?? importedCount + skippedCount)}
          tone="gray"
        />
        <StatCard
          icon={<Clock className="h-7 w-7" />}
          label="Processed in"
          value={meta ? `${(meta.processingMs / 1000).toFixed(1)}s` : '—'}
          tone="gray"
        />
      </div>

      {meta?.failedBatches ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {meta.failedBatches} batch(es) failed AI mapping after retries; those rows were skipped.
          You can re-upload to retry them.
        </div>
      ) : null}

      {/* Skipped records */}
      {skippedRecords.length > 0 && (
        <div className="rounded-xl border border-gray-100">
          <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-700">
            Skipped rows ({skippedRecords.length})
          </div>
          <div className="max-h-52 overflow-auto">
            <ul className="divide-y divide-gray-50 text-sm">
              {skippedRecords.map((s) => (
                <li key={s.index} className="flex items-center justify-between px-4 py-2">
                  <span className="font-mono text-xs text-gray-400">row #{s.index + 1}</span>
                  <span className="text-gray-600">{s.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Mapped records */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-700">
            Mapped records ({formatNumber(importedCount)})
          </h3>
          <button
            onClick={() => downloadResultCsv(result, `groweasy-${fileName || 'import'}.csv`)}
            disabled={importedCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" /> Download CSV
          </button>
        </div>
        <MappedResultsTable records={result.importedRecords} />
      </div>
    </div>
  );
}
