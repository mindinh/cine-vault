import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../src/app';

describe('Health HTTP endpoint', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('returns application liveness through the versioned API prefix', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect({ status: 'ok', service: 'cine-vault-api' });
  });

  it('returns API version metadata from HealthService', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health/version')
      .expect(200)
      .expect({ version: '1.0.0', service: 'cine-vault-api' });
  });

  it('does not expose health without the global prefix', async () => {
    await request(app.getHttpServer()).get('/health').expect(404);
  });

  it('allows the local Next.js origin through CORS', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:3001')
      .expect('Access-Control-Allow-Origin', 'http://localhost:3001')
      .expect(200);
  });
});
