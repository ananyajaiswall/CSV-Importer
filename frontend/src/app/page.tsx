'use client';

import { useCallback, useState } from 'react';
import { Sparkles, RotateCcw, XCircle } from 'lucide-react';
import { FileDropzone } from '@/components/FileDropzone';
import { FileCard } from '@/components/FileCard';
import { DataPreviewTable } from '@/components/DataPreviewTable';
import { ImportSummary } from '@/components/ImportSummary';
import { ProgressBar } from '@/components/ProgressBar';
import { Spinner } from '@/components/Spinner';
import { useCsvParser } from '@/hooks/useCsvParser';
import { useImport } from '@/hooks/useImport';
import { useToast } from '@/hooks/useToast';

export default function HomePage() {
  const { toast } = useToast();
  const parser = useCsvParser();
  const importer = useImport();
  const [file, setFile] = useState<File | null>(null);

  const handleFile = useCallback(
    (picked: File) => {
      // react-dropzone rejections arrive as a synthetic empty File.
      const rejection = (picked as unknown as { __rejection?: string }).__rejection;
      if (rejection) {
        toast(rejection, 'error');
        return;
      }
      setFile(picked);
      importer.reset();
      parser.parse(picked);
    },
    [parser, importer, toast]
  );

  const handleReset = useCallback(() => {
    parser.reset();
    importer.reset();
    setFile(null);
  }, [parser, importer]);

  const handleImport = useCallback(async () => {
    if (!file) return;
    const result = await importer.startImport(file);
    if (result) {
      toast(
        `Imported ${result.importedCount} record${result.importedCount === 1 ? '' : 's'}` +
          (result.skippedCount ? `, skipped ${result.skippedCount}` : ''),
        result.skippedCount ? 'info' : 'success'
      );
    }
  }, [file, importer, toast]);

  const isBusy = parser.status === 'parsing' || importer.status === 'uploading';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Intro */}
      <section className="mb-8">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">
          Import leads into GrowEasy
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-gray-500">
          Upload any CSV — messy headers, mixed formats, extra columns. Our AI maps and normalizes
          each row into the GrowEasy CRM schema. Rows without a valid email or mobile are skipped.
        </p>
      </section>

      {/* Step 1: Upload */}
      {!file && <FileDropzone onFile={handleFile} disabled={isBusy} />}

      {/* Selected file + parse progress */}
      {file && (
        <div className="space-y-6">
          <FileCard
            name={file.name}
            size={file.size}
            onRemove={handleReset}
            disabled={isBusy}
          />

          {parser.status === 'parsing' && (
            <div className="rounded-xl border border-gray-100 bg-white p-4">
              <div className="mb-2 flex items-center gap-2 text-sm text-gray-600">
                <Spinner /> Parsing CSV ({parser.rowCount.toLocaleString()} rows)…
              </div>
              <ProgressBar value={parser.progress} />
            </div>
          )}

          {parser.status === 'error' && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <XCircle className="h-4 w-4 shrink-0" /> {parser.error}
            </div>
          )}

          {/* Step 2: Preview + import */}
          {parser.status === 'done' && parser.parsed && importer.status !== 'success' && (
            <>
              <DataPreviewTable
                fields={parser.parsed.fields}
                rows={parser.parsed.rows}
                totalRows={parser.rowCount}
              />

              {importer.status === 'uploading' ? (
                <div className="rounded-xl border border-gray-100 bg-white p-4">
                  <div className="mb-2 flex items-center gap-2 text-sm text-gray-600">
                    <Spinner /> AI is mapping {parser.rowCount.toLocaleString()} rows to the CRM
                    schema…
                  </div>
                  <ProgressBar value={importer.progress} />
                  <button
                    onClick={importer.cancel}
                    className="mt-3 text-xs font-medium text-gray-500 underline-offset-2 hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleImport}
                    className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" /> Import to GrowEasy
                  </button>
                  <button
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                  >
                    <RotateCcw className="h-4 w-4" /> Choose different file
                  </button>
                </div>
              )}

              {importer.status === 'error' && importer.error && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  <XCircle className="h-4 w-4 shrink-0" /> {importer.error}
                </div>
              )}
            </>
          )}

          {/* Step 3: Results */}
          {importer.status === 'success' && importer.result && (
            <>
              <ImportSummary result={importer.result} fileName={file.name.replace(/\.csv$/i, '')} />
              <div>
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  <RotateCcw className="h-4 w-4" /> Import another file
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
