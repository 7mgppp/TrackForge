import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/index.js';
import { authorizeRoles } from '../src/middleware/roleMiddleware.js';
import { startTestDb, clearTestDb, stopTestDb } from './helpers/testDb.js';

before(async () => {
  await startTestDb();
  await User.init();
});

beforeEach(async () => {
  await clearTestDb();
});

after(async () => {
  await stopTestDb();
});

test('Layer 3: register, prevent duplicate email, login, and fetch /api/auth/me', async () => {
  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Maya Lin',
    email: 'maya@trackforge.dev',
    password: 'Password123!',
    role: 'ADMIN', // must be ignored on public signup
  });

  assert.equal(regRes.statusCode, 201);
  assert.equal(regRes.body.success, true);
  assert.equal(regRes.body.data.user.email, 'maya@trackforge.dev');
  assert.equal(regRes.body.data.user.role, 'MEMBER');
  assert.equal(regRes.body.data.user.password, undefined);
  assert.ok(regRes.body.data.token);

  // Duplicate email rejected with 409
  const dupRes = await request(app).post('/api/auth/register').send({
    name: 'Another Maya',
    email: 'maya@trackforge.dev',
    password: 'Password123!',
  });
  assert.equal(dupRes.statusCode, 409);
  assert.equal(dupRes.body.error.code, 'EMAIL_TAKEN');

  // Wrong password rejected with 401
  const badLogin = await request(app).post('/api/auth/login').send({
    email: 'maya@trackforge.dev',
    password: 'WrongPassword!',
  });
  assert.equal(badLogin.statusCode, 401);
  assert.equal(badLogin.body.error.code, 'INVALID_CREDENTIALS');

  // Valid login returns fresh token
  const loginRes = await request(app).post('/api/auth/login').send({
    email: 'maya@trackforge.dev',
    password: 'Password123!',
  });
  assert.equal(loginRes.statusCode, 200);
  const { token } = loginRes.body.data;

  // Protected /api/auth/me works with Bearer token
  const meRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(meRes.statusCode, 200);
  assert.equal(meRes.body.data.user.email, 'maya@trackforge.dev');

  // Missing or invalid token rejected with 401
  const noAuth = await request(app).get('/api/auth/me');
  assert.equal(noAuth.statusCode, 401);

  const badAuth = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer not-a-real-jwt');
  assert.equal(badAuth.statusCode, 401);
});

test('Layer 3: validation errors return 400 and authorizeRoles enforces RBAC', async () => {
  const invalidRes = await request(app).post('/api/auth/register').send({
    name: 'A',
    email: 'not-an-email',
    password: '123',
  });
  assert.equal(invalidRes.statusCode, 400);
  assert.equal(invalidRes.body.error.code, 'VALIDATION_ERROR');
  assert.ok(Array.isArray(invalidRes.body.error.details));
  assert.equal(invalidRes.body.error.details.length, 3);

  const guard = authorizeRoles('ADMIN');
  let capturedError;
  guard({ user: { role: 'MEMBER' } }, {}, (err) => {
    capturedError = err;
  });
  assert.equal(capturedError.statusCode, 403);

  let passed = false;
  guard({ user: { role: 'ADMIN' } }, {}, (err) => {
    passed = err === undefined;
  });
  assert.equal(passed, true);

  // Deprecated MANAGER role is rejected by User schema
  await assert.rejects(
    () =>
      User.create({
        name: 'Invalid Role User',
        email: 'manager@trackforge.dev',
        password: 'Password123!',
        role: 'MANAGER',
      }),
    (err) => err.name === 'ValidationError'
  );
});
