import type { Request, Response } from 'express';
import { parseCsv } from '../utils/csv';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { importRowsBodySchema } from '../validators/importRequest';
import { runImport } from '../services/importService';

/**
 * POST /api/import
 * Multipart CSV upload (field name: `file`). The backend parses the CSV, maps
 * it via the AI pipeline and returns the strict import result.
 */
export const importCsv = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    throw AppError.badRequest('No file uploaded. Attach a CSV under the "file" field.');
  }

  const { rows } = parseCsv(file.buffer);
  const result = await runImport(rows, { fileName: file.originalname });

  res.status(200).json(result);
});

/**
 * POST /api/import/rows
 * JSON body of already-parsed rows: `{ rows: [{...}], fileName?: string }`.
 * Lets the frontend reuse the rows it parsed locally for the preview without
 * re-uploading the file.
 */
export const importRows = asyncHandler(async (req: Request, res: Response) => {
  const parsed = importRowsBodySchema.safeParse(req.body);
  if (!parsed.success) {
    throw AppError.badRequest('Invalid request body.', parsed.error.issues);
  }

  const { rows, fileName } = parsed.data;
  const result = await runImport(rows, { fileName });

  res.status(200).json(result);
});
