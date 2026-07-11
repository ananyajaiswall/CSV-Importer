import { z } from 'zod';

/**
 * Validators for the public import API surface.
 *
 * The primary endpoint accepts a multipart CSV file (validated by Multer +
 * the CSV parser). A secondary JSON endpoint accepts already-parsed rows so
 * the frontend — which parses locally for the preview — can post the rows it
 * already holds without re-uploading the file.
 */

/** A single raw CSV row: an object of string-ish cell values keyed by header. */
export const rawRowSchema = z.record(
  z.string(),
  z.union([z.string(), z.number(), z.boolean(), z.null()]).transform((v) =>
    v === null || v === undefined ? '' : String(v)
  )
);

export type RawRow = Record<string, string>;

export const importRowsBodySchema = z.object({
  rows: z
    .array(rawRowSchema)
    .min(1, 'At least one row is required')
    .max(50_000, 'Too many rows in a single request'),
  fileName: z.string().max(255).optional(),
});

export type ImportRowsBody = z.infer<typeof importRowsBodySchema>;
