'use client';

import { useCallback, useRef, useState } from 'react';
import Papa from 'papaparse';
import type { ParsedCsv, RawRow } from '@/types';
import { PREVIEW_ROW_LIMIT } from '@/constants';
import { validateCsvFile } from '@/utils/csvFile';

type ParserStatus = 'idle' | 'parsing' | 'done' | 'error';

interface UseCsvParserState {
  status: ParserStatus;
  progress: number; // 0..100 (best-effort, based on bytes read)
  rowCount: number;
  parsed: ParsedCsv | null;
  error: string | null;
}

const INITIAL: UseCsvParserState = {
  status: 'idle',
  progress: 0,
  rowCount: 0,
  parsed: null,
  error: null,
};

/**
 * Streaming CSV parser hook built on PapaParse's chunked worker mode.
 *
 * Parsing large files in chunks (rather than one giant string) keeps the main
 * thread responsive and avoids OOM on big uploads. We cap retained preview rows
 * at PREVIEW_ROW_LIMIT while still counting the full row total.
 */
export function useCsvParser() {
  const [state, setState] = useState<UseCsvParserState>(INITIAL);
  const abortRef = useRef<Papa.Parser | null>(null);

  const reset = useCallback(() => {
    const parser = abortRef.current;
    abortRef.current = null;
    try {
      parser?.abort();
    } catch {
      // Ignore stale parser instances that have already finished parsing.
    }
    setState(INITIAL);
  }, []);

  const parse = useCallback((file: File) => {
    const validationError = validateCsvFile(file);
    if (validationError) {
      setState({ ...INITIAL, status: 'error', error: validationError });
      return;
    }

    const previewRows: RawRow[] = [];
    let fields: string[] = [];
    let total = 0;
    const fileSize = file.size || 1;

    setState({ ...INITIAL, status: 'parsing' });

    Papa.parse<RawRow>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
      worker: true, // parse off the main thread
      chunk: (results, parser) => {
        abortRef.current = parser;
        if (fields.length === 0 && results.meta.fields) {
          fields = results.meta.fields.map((f) => f.trim());
        }
        for (const row of results.data) {
          total += 1;
          if (previewRows.length < PREVIEW_ROW_LIMIT) {
            previewRows.push(normalizeRow(row));
          }
        }
        const bytesRead = results.meta.cursor ?? 0;
        const progress = Math.min(99, Math.round((bytesRead / fileSize) * 100));
        setState((s) => ({ ...s, progress, rowCount: total }));
      },
      complete: () => {
        abortRef.current = null;
        if (total === 0) {
          setState({
            ...INITIAL,
            status: 'error',
            error: 'No data rows were found in this CSV.',
          });
          return;
        }
        setState({
          status: 'done',
          progress: 100,
          rowCount: total,
          error: null,
          parsed: {
            rows: previewRows,
            fields,
            fileName: file.name,
            fileSize: file.size,
          },
        });
      },
      error: (err) => {
        abortRef.current = null;
        setState({
          ...INITIAL,
          status: 'error',
          error: `Failed to parse CSV: ${err.message}`,
        });
      },
    });
  }, []);

  return { ...state, parse, reset };
}

function normalizeRow(row: RawRow): RawRow {
  const out: RawRow = {};
  for (const [key, value] of Object.entries(row)) {
    out[key.trim()] = value == null ? '' : String(value).trim();
  }
  return out;
}
