'use client';

import { useCallback, useRef, useState } from 'react';
import { importCsvFile, ImportApiError } from '@/services/importApi';
import type { ImportResult } from '@/types';

type ImportStatus = 'idle' | 'uploading' | 'success' | 'error';

interface UseImportState {
  status: ImportStatus;
  result: ImportResult | null;
  error: string | null;
  /** Best-effort elapsed-time driven progress for indeterminate AI work. */
  progress: number;
}

const INITIAL: UseImportState = {
  status: 'idle',
  result: null,
  error: null,
  progress: 0,
};

/**
 * Drives the upload -> AI mapping -> result lifecycle.
 *
 * AI mapping duration is unknown up front, so we show a smoothly-advancing
 * indeterminate progress bar that eases toward (but never reaches) 95% until
 * the real response lands. Supports cancellation via AbortController.
 */
export function useImport() {
  const [state, setState] = useState<UseImportState>(INITIAL);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    stopTimer();
    setState(INITIAL);
  }, [stopTimer]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    stopTimer();
    setState((s) => ({ ...s, status: 'idle', progress: 0 }));
  }, [stopTimer]);

  const startImport = useCallback(
    async (file: File): Promise<ImportResult | null> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setState({ ...INITIAL, status: 'uploading', progress: 8 });

      // Ease progress toward 95% while we wait on the AI.
      stopTimer();
      timerRef.current = setInterval(() => {
        setState((s) =>
          s.status === 'uploading'
            ? { ...s, progress: Math.min(95, s.progress + Math.max(0.5, (95 - s.progress) * 0.08)) }
            : s
        );
      }, 400);

      try {
        const result = await importCsvFile(file, controller.signal);
        stopTimer();
        setState({ status: 'success', result, error: null, progress: 100 });
        return result;
      } catch (err) {
        stopTimer();
        if ((err as Error).name === 'AbortError') {
          setState({ ...INITIAL });
          return null;
        }
        const message =
          err instanceof ImportApiError ? err.message : 'Unexpected error during import.';
        setState({ status: 'error', result: null, error: message, progress: 0 });
        return null;
      }
    },
    [stopTimer]
  );

  return { ...state, startImport, cancel, reset };
}
