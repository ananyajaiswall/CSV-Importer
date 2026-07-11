'use client';

import { useCallback } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { UploadCloud, FileWarning } from 'lucide-react';
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE_BYTES } from '@/constants';
import { formatBytes, cn } from '@/utils/format';

interface FileDropzoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
}

/**
 * Drag-and-drop CSV picker. Validates type + size via react-dropzone and
 * surfaces rejection reasons to the caller through onFile guards.
 */
export function FileDropzone({ onFile, disabled }: FileDropzoneProps) {
  const onDrop = useCallback(
    (accepted: File[], rejections: FileRejection[]) => {
      if (rejections.length > 0) {
        // Bubble up the first human-readable rejection via a throwaway File-less path.
        const reason = rejections[0].errors[0]?.message ?? 'File rejected.';
        // Represent rejection as a synthetic error the parent can show.
        const err = new File([], rejections[0].file.name);
        Object.defineProperty(err, '__rejection', { value: reason });
        onFile(err);
        return;
      }
      if (accepted[0]) onFile(accepted[0]);
    },
    [onFile]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: ACCEPTED_FILE_TYPES,
    maxSize: MAX_FILE_SIZE_BYTES,
    multiple: false,
    disabled,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        'group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-12 text-center transition',
        isDragReject
          ? 'border-rose-300 bg-rose-50'
          : isDragActive
            ? 'border-brand-400 bg-brand-50'
            : 'border-gray-200 bg-white hover:border-brand-300 hover:bg-brand-50/40',
        disabled && 'cursor-not-allowed opacity-60'
      )}
      role="button"
      aria-label="Upload CSV file"
      aria-disabled={disabled}
    >
      <input {...getInputProps()} />
      <div
        className={cn(
          'flex h-14 w-14 items-center justify-center rounded-full transition',
          isDragReject ? 'bg-rose-100 text-rose-600' : 'bg-brand-100 text-brand-600'
        )}
      >
        {isDragReject ? <FileWarning className="h-7 w-7" /> : <UploadCloud className="h-7 w-7" />}
      </div>
      <div>
        <p className="text-sm font-medium text-gray-900">
          {isDragActive
            ? isDragReject
              ? 'That file type is not supported'
              : 'Drop your CSV here'
            : 'Drag & drop a CSV, or click to browse'}
        </p>
        <p className="mt-1 text-xs text-gray-500">
          CSV files only · up to {formatBytes(MAX_FILE_SIZE_BYTES)}
        </p>
      </div>
    </div>
  );
}
