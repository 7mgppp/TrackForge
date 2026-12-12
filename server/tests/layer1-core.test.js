import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

test('Layer 1: GET /api/health returns 200 with ok status and database field', async () => {
  const res = await request(app).get('/api/health');

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.message, 'TrackForge API is running');
  assert.ok(typeof res.body.database === 'string');
  assert.ok(typeof res.body.timestamp === 'string');
  assert.ok(res.headers['x-content-type-options'] === 'nosniff');
});

test('Layer 1: connectDB fails fast outside test mode when MONGODB_URI is missing', async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'development';
    await assert.rejects(
      () => connectDB(''),
      /MONGODB_URI is required/
    );
  } finally {
    process.env.NODE_ENV = previousNodeEnv;
  }
});

test('Layer 1: unknown route returns standardized 404 JSON error', async () => {
  const res = await request(app).get('/api/does-not-exist');

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});

test('Layer 1: malformed JSON returns standardized 400 JSON error', async () => {
  const res = await request(app)
    .post('/api/health')
    .set('Content-Type', 'application/json')
    .send('{"invalid":');

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'INVALID_JSON');
});
