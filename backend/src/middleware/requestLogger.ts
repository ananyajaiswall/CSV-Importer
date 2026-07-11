import morgan from 'morgan';
import { logger } from '../utils/logger';
import { isTest } from '../config/env';

/**
 * HTTP access logging via morgan, piped through the structured pino logger so
 * everything lands in one stream. Disabled under test to keep output clean.
 */
export const requestLogger = morgan(
  ':method :url :status :res[content-length] - :response-time ms',
  {
    stream: {
      write: (message: string) => logger.info(message.trim()),
    },
    skip: () => isTest,
  }
);
