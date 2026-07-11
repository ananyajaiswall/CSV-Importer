import multer, { MulterError } from 'multer';
import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

/**
 * Multer configured for a single in-memory CSV upload.
 *
 *   - hard 10 MB (configurable) size cap enforced by Multer itself,
 *   - MIME + extension allow-list so non-CSV files are rejected early,
 *   - memory storage: we never persist untrusted files to disk.
 */
const ALLOWED_MIME = new Set([
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel', // Excel/Windows often label CSVs this way
  'text/plain',
  'application/octet-stream', // some browsers send this for .csv
]);

const storage = multer.memoryStorage();

const uploader = multer({
  storage,
  limits: {
    fileSize: env.MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const extOk = file.originalname.toLowerCase().endsWith('.csv');
    const mimeOk = ALLOWED_MIME.has(file.mimetype);
    if (extOk && mimeOk) {
      cb(null, true);
      return;
    }
    cb(
      AppError.unsupportedMedia(
        `Only .csv files are accepted (received "${file.originalname}", type "${file.mimetype}").`
      )
    );
  },
});

const singleCsv = uploader.single('file');

/** Wrap Multer so its errors become our typed AppError with correct status codes. */
export function uploadCsv(req: Request, res: Response, next: NextFunction): void {
  singleCsv(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(
          AppError.payloadTooLarge(
            `File exceeds the ${Math.round(env.MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB limit.`
          )
        );
        return;
      }
      next(AppError.badRequest(`Upload error: ${err.message}`));
      return;
    }
    next(err);
  });
}
