import { API_BASE_URL } from '@/constants';
import type { ApiError, ImportResult, RawRow } from '@/types';

export class ImportApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
    this.name = 'ImportApiError';
  }
}

async function parseError(res: Response): Promise<ImportApiError> {
  let message = `Request failed (${res.status})`;
  let code: string | undefined;
  try {
    const body = (await res.json()) as ApiError;
    if (body?.error?.message) {
      message = body.error.message;
      code = body.error.code;
    }
  } catch {
    // non-JSON error body — keep the default message
  }
  return new ImportApiError(message, res.status, code);
}

/**
 * Upload a CSV file to the backend for AI mapping.
 * Uses an AbortController-friendly signal and surfaces typed errors.
 */
export async function importCsvFile(
  file: File,
  signal?: AbortSignal
): Promise<ImportResult> {
  const form = new FormData();
  form.append('file', file);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/api/import`, {
      method: 'POST',
      body: form,
      signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ImportApiError(
      'Could not reach the import server. Is the backend running?',
      0,
      'NETWORK_ERROR'
    );
  }

  if (!res.ok) throw await parseError(res);
  return (await res.json()) as ImportResult;
}

/** Alternative path: send already-parsed rows as JSON. */
export async function importRows(
  rows: RawRow[],
  fileName?: string,
  signal?: AbortSignal
): Promise<ImportResult> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/api/import/rows`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows, fileName }),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ImportApiError('Could not reach the import server.', 0, 'NETWORK_ERROR');
  }

  if (!res.ok) throw await parseError(res);
  return (await res.json()) as ImportResult;
}
