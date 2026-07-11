import type { Request, Response } from 'express';
import { env } from '../config/env';

/** GET /api/health — lightweight liveness/readiness probe. */
export function health(_req: Request, res: Response): void {
  res.status(200).json({
    status: 'ok',
    service: 'groweasy-importer',
    provider: env.LLM_PROVIDER,
    model: env.LLM_PROVIDER === 'openai' ? env.OPENAI_MODEL : 'mock',
    batchSize: env.BATCH_SIZE,
    uptime: Math.round(process.uptime()),
  });
}
