'use client';

import { useRef, type ReactNode } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { cn } from '@/utils/format';

export interface Column<T> {
  key: string;
  header: string;
  width?: number;
  render: (row: T, index: number) => ReactNode;
  className?: string;
}

interface VirtualTableProps<T> {
  columns: Array<Column<T>>;
  rows: T[];
  rowHeight?: number;
  height?: number;
  getRowKey?: (row: T, index: number) => string | number;
  emptyMessage?: string;
}

/**
 * A windowed table that renders only the visible rows, so 10k+ rows scroll at
 * 60fps. Columns have fixed widths; the shared scroll container gives a sticky
 * header and synchronized horizontal scroll for wide datasets.
 */
export function VirtualTable<T>({
  columns,
  rows,
  rowHeight = 44,
  height = 440,
  getRowKey,
  emptyMessage = 'No rows to display.',
}: VirtualTableProps<T>) {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 12,
  });

  const totalWidth = columns.reduce((sum, c) => sum + (c.width ?? 160), 0);

  if (rows.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div
      ref={parentRef}
      className="relative overflow-auto rounded-xl border border-gray-100 bg-white"
      style={{ height }}
    >
      <div style={{ width: Math.max(totalWidth, 0) }}>
        {/* Sticky header */}
        <div className="sticky top-0 z-10 flex border-b border-gray-200 bg-gray-50">
          {columns.map((col) => (
            <div
              key={col.key}
              className="shrink-0 px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
              style={{ width: col.width ?? 160 }}
            >
              {col.header}
            </div>
          ))}
        </div>

        {/* Virtualized body */}
        <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
          {virtualizer.getVirtualItems().map((vRow) => {
            const row = rows[vRow.index];
            return (
              <div
                key={getRowKey ? getRowKey(row, vRow.index) : vRow.key}
                className={cn(
                  'absolute left-0 flex border-b border-gray-50',
                  vRow.index % 2 === 1 && 'bg-gray-50/40'
                )}
                style={{
                  top: 0,
                  transform: `translateY(${vRow.start}px)`,
                  height: vRow.size,
                  width: '100%',
                }}
              >
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className={cn(
                      'flex shrink-0 items-center truncate px-3 text-sm text-gray-700',
                      col.className
                    )}
                    style={{ width: col.width ?? 160 }}
                    title={typeof row === 'object' ? undefined : String(row)}
                  >
                    <span className="truncate">{col.render(row, vRow.index)}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
