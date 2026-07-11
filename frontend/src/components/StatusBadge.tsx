import type { CrmStatus, DataSource } from '@/types';
import { STATUS_LABELS, STATUS_STYLES } from '@/constants';
import { cn } from '@/utils/format';

export function StatusBadge({ status }: { status: CrmStatus }) {
  return (
    <span
      className={cn(
        'inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium',
        STATUS_STYLES[status] ?? STATUS_STYLES['']
      )}
    >
      {STATUS_LABELS[status] ?? '—'}
    </span>
  );
}

export function SourceBadge({ source }: { source: DataSource }) {
  if (!source) return <span className="text-gray-400">—</span>;
  return (
    <span className="inline-block whitespace-nowrap rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700">
      {source.replace(/_/g, ' ')}
    </span>
  );
}
