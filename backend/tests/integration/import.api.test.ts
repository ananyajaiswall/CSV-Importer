import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import path from 'node:path';
import type { Application } from 'express';
import { createApp } from '../../src/app';

let app: Application;

beforeAll(() => {
  app = createApp();
});

const fixture = path.join(__dirname, '..', 'fixtures', 'leads.csv');

describe('POST /api/import', () => {
  it('imports a valid CSV file and returns the contract shape', async () => {
    const res = await request(app)
      .post('/api/import')
      .attach('file', fixture)
      .expect(200);

    expect(res.body).toHaveProperty('importedCount');
    expect(res.body).toHaveProperty('skippedCount');
    expect(Array.isArray(res.body.importedRecords)).toBe(true);
    expect(Array.isArray(res.body.skippedRecords)).toBe(true);

    // The fixture has one row with no email/phone -> at least one skip.
    expect(res.body.skippedCount).toBeGreaterThanOrEqual(1);
    const skip = res.body.skippedRecords.find(
      (s: { reason: string }) => s.reason === 'Missing email and mobile'
    );
    expect(skip).toBeTruthy();
  });

  it('rejects a non-CSV file with 415', async () => {
    await request(app)
      .post('/api/import')
      .attach('file', Buffer.from('not a csv'), { filename: 'notes.txt', contentType: 'text/plain' })
      .expect(415);
  });

  it('rejects a request with no file with 400', async () => {
    await request(app).post('/api/import').expect(400);
  });
});

describe('POST /api/import/rows', () => {
  it('imports already-parsed rows', async () => {
    const res = await request(app)
      .post('/api/import/rows')
      .send({
        rows: [
          { name: 'Aarav', email: 'aarav@example.com', phone: '9876543210' },
          { name: 'Ghost' },
        ],
      })
      .expect(200);

    expect(res.body.importedCount).toBe(1);
    expect(res.body.skippedCount).toBe(1);
  });

  it('rejects an empty rows array with 400', async () => {
    await request(app).post('/api/import/rows').send({ rows: [] }).expect(400);
  });
});

describe('GET /api/health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.provider).toBe('mock');
  });
});

describe('unknown route', () => {
  it('returns a 404 envelope', async () => {
    const res = await request(app).get('/api/nope').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
