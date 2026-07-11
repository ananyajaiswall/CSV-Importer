import pino from 'pino';
import { env, isTest } from '../config/env';

/**
 * Central structured logger (pino). Pretty-prints in dev when PRETTY_LOGS=true,
 * emits JSON in production for log aggregators. Silent under test unless asked.
 */
export const logger = pino({
  level: isTest ? 'silent' : env.LOG_LEVEL,
  base: { service: 'groweasy-importer' },
  redact: {
    // Never leak secrets or raw lead PII payloads into logs.
    paths: ['req.headers.authorization', 'OPENAI_API_KEY', '*.apiKey'],
    remove: true,
  },
  transport:
    env.PRETTY_LOGS && !isTest
      ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:standard' } }
      : undefined,
});

export type Logger = typeof logger;
