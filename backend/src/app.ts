import express, { type Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import routes from './routes';
import { openApiSpec } from './docs/openapi';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

/**
 * Build and configure the Express application. Kept separate from `server.ts`
 * so tests can import the app without binding a port.
 */
export function createApp(): Application {
  const app = express();

  // Security headers. Relax CSP only for the Swagger UI assets it needs.
  app.use(
    helmet({
      contentSecurityPolicy: false, // swagger-ui-express injects inline assets
    })
  );

  // CORS — allow all when CORS_ORIGIN=*, else an explicit allow-list.
  const origins = env.CORS_ORIGIN.split(',').map((o) => o.trim());
  app.use(
    cors({
      origin: env.CORS_ORIGIN === '*' ? true : origins,
      methods: ['GET', 'POST'],
    })
  );

  app.disable('x-powered-by');
  app.use(requestLogger);

  // API routes (JSON body parsing is applied per-route where needed).
  app.use('/api', routes);

  // API documentation.
  app.get('/api/docs.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec as object));

  // Root convenience redirect.
  app.get('/', (_req, res) => res.redirect('/api/docs'));

  // 404 + centralised error handling (must be last).
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
