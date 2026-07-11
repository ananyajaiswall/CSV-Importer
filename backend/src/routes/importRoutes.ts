import { Router } from 'express';
import express from 'express';
import { uploadCsv } from '../middleware/upload';
import { importRateLimiter } from '../middleware/rateLimiter';
import { importCsv, importRows } from '../controllers/importController';

const router = Router();

// Multipart CSV file upload.
router.post('/', importRateLimiter, uploadCsv, importCsv);

// JSON rows (already parsed on the client). Cap the JSON body for safety.
router.post('/rows', importRateLimiter, express.json({ limit: '15mb' }), importRows);

export default router;
