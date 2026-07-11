import { CRM_STATUS_WITH_EMPTY } from '../config/crmStatus';
import { DATA_SOURCE_VALUES } from '../config/dataSources';
import { CRM_FIELD_KEYS } from '../schemas/crmRecord';
import { env } from '../config/env';

/**
 * OpenAPI 3.0 document, built from the live config so the enum lists in the
 * docs always match the Zod validators. Served as raw JSON at /api/docs.json
 * and rendered by Swagger UI at /api/docs.
 */
const crmRecordProperties = CRM_FIELD_KEYS.reduce<Record<string, unknown>>((acc, key) => {
  if (key === 'crm_status') {
    acc[key] = { type: 'string', enum: [...CRM_STATUS_WITH_EMPTY] };
  } else if (key === 'data_source') {
    acc[key] = { type: 'string', enum: [...DATA_SOURCE_VALUES] };
  } else {
    acc[key] = { type: 'string' };
  }
  return acc;
}, {});

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'GrowEasy CSV Importer API',
    version: '1.0.0',
    description:
      'AI-powered CSV import for the GrowEasy CRM. Upload arbitrary CSV files; the backend maps and normalises them into the strict GrowEasy schema using an LLM, with Zod-validated, retried, batched processing.',
  },
  servers: [{ url: `http://localhost:${env.PORT}`, description: 'Local' }],
  tags: [
    { name: 'Import', description: 'CSV import endpoints' },
    { name: 'System', description: 'Health & diagnostics' },
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'Liveness/readiness probe',
        responses: {
          '200': {
            description: 'Service is healthy',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Health' },
              },
            },
          },
        },
      },
    },
    '/api/import': {
      post: {
        tags: ['Import'],
        summary: 'Import a CSV file',
        description:
          'Upload a single CSV file (max 10 MB). Returns imported + skipped records. A record with neither a valid email nor a mobile number is skipped.',
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: {
                  file: { type: 'string', format: 'binary', description: 'CSV file' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Import processed',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ImportResult' } },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '413': { $ref: '#/components/responses/PayloadTooLarge' },
          '415': { $ref: '#/components/responses/UnsupportedMedia' },
          '429': { $ref: '#/components/responses/RateLimited' },
          '502': { $ref: '#/components/responses/AiFailure' },
        },
      },
    },
    '/api/import/rows': {
      post: {
        tags: ['Import'],
        summary: 'Import already-parsed rows',
        description:
          'Send rows parsed on the client (JSON). Useful when the frontend already parsed the CSV for preview.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['rows'],
                properties: {
                  rows: {
                    type: 'array',
                    items: { type: 'object', additionalProperties: { type: 'string' } },
                  },
                  fileName: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Import processed',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ImportResult' } },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '429': { $ref: '#/components/responses/RateLimited' },
          '502': { $ref: '#/components/responses/AiFailure' },
        },
      },
    },
  },
  components: {
    schemas: {
      Health: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'ok' },
          service: { type: 'string' },
          provider: { type: 'string' },
          model: { type: 'string' },
          batchSize: { type: 'integer' },
          uptime: { type: 'integer' },
        },
      },
      CrmRecord: {
        type: 'object',
        properties: crmRecordProperties,
      },
      SkippedRecord: {
        type: 'object',
        properties: {
          index: { type: 'integer', example: 12 },
          reason: { type: 'string', example: 'Missing email and mobile' },
        },
      },
      ImportResult: {
        type: 'object',
        properties: {
          importedCount: { type: 'integer', example: 120 },
          skippedCount: { type: 'integer', example: 5 },
          importedRecords: { type: 'array', items: { $ref: '#/components/schemas/CrmRecord' } },
          skippedRecords: { type: 'array', items: { $ref: '#/components/schemas/SkippedRecord' } },
          meta: {
            type: 'object',
            properties: {
              totalRows: { type: 'integer' },
              provider: { type: 'string' },
              totalBatches: { type: 'integer' },
              failedBatches: { type: 'integer' },
              droppedColumns: { type: 'array', items: { type: 'string' } },
              processingMs: { type: 'integer' },
            },
          },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: {},
            },
          },
        },
      },
    },
    responses: {
      BadRequest: {
        description: 'Invalid request / CSV',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      PayloadTooLarge: {
        description: 'File exceeds 10 MB',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      UnsupportedMedia: {
        description: 'Not a CSV file',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      RateLimited: {
        description: 'Too many requests',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      AiFailure: {
        description: 'AI mapping failed after retries',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
    },
  },
} as const;
