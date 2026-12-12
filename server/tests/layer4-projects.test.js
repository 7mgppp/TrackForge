import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { Activity, Project, User } from '../src/models/index.js';
import { startTestDb, clearTestDb, stopTestDb } from './helpers/testDb.js';

async function registerAndToken(name, email) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return { user: res.body.data.user, token: res.body.data.token };
}

before(async () => {
  await startTestDb();
  await Promise.all([User.init(), Project.init(), Activity.init()]);
});

beforeEach(async () => {
  await clearTestDb();
});

after(async () => {
  await stopTestDb();
});

test('Layer 4: Projects CRUD, key lookup, duplicate key check, and access isolation', async () => {
  const owner = await registerAndToken('Maya Lin', 'maya@trackforge.dev');
  const member = await registerAndToken('Daniel Park', 'daniel@trackforge.dev');
  const outsider = await registerAndToken('External User', 'outsider@trackforge.dev');

  // Create project
  const createRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      name: 'Core Platform API',
      key: 'tf',
      description: 'Backend API services',
      members: [member.user._id],
    });

  assert.equal(createRes.statusCode, 201);
  const project = createRes.body.data.project;
  assert.equal(project.key, 'TF');
  assert.equal(project.members.length, 2);

  // Duplicate key rejected
  const dupRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({ name: 'Another', key: 'TF' });
  assert.equal(dupRes.statusCode, 409);

  // Member can list and fetch by key
  const memberList = await request(app)
    .get('/api/projects')
    .set('Authorization', `Bearer ${member.token}`);
  assert.equal(memberList.statusCode, 200);
  assert.equal(memberList.body.data.projects.length, 1);

  const byKey = await request(app)
    .get('/api/projects/TF')
    .set('Authorization', `Bearer ${member.token}`);
  assert.equal(byKey.statusCode, 200);
  assert.equal(byKey.body.data.project._id, project._id);

  // Outsider cannot read project
  const outsiderRes = await request(app)
    .get(`/api/projects/${project._id}`)
    .set('Authorization', `Bearer ${outsider.token}`);
  assert.equal(outsiderRes.statusCode, 403);

  // Non-owner member cannot PATCH or DELETE project
  const memberPatch = await request(app)
    .patch(`/api/projects/${project._id}`)
    .set('Authorization', `Bearer ${member.token}`)
    .send({ status: 'COMPLETED' });
  assert.equal(memberPatch.statusCode, 403);

  // Owner can PATCH project
  const ownerPatch = await request(app)
    .patch(`/api/projects/${project._id}`)
    .set('Authorization', `Bearer ${owner.token}`)
    .send({ status: 'COMPLETED', description: 'Delivered v1' });
  assert.equal(ownerPatch.statusCode, 200);
  assert.equal(ownerPatch.body.data.project.status, 'COMPLETED');

  // Activity entries recorded for create + update
  const activities = await Activity.find({ project: project._id });
  assert.equal(activities.length, 2);

  // Owner can DELETE project and cascade cleans up Activity
  const delRes = await request(app)
    .delete(`/api/projects/${project._id}`)
    .set('Authorization', `Bearer ${owner.token}`);
  assert.equal(delRes.statusCode, 200);
  assert.equal(delRes.body.data.deletedId, project._id);
  assert.equal(await Activity.countDocuments({ project: project._id }), 0);
});
