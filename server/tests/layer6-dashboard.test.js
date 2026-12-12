import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { Activity, Comment, Issue, Project, User } from '../src/models/index.js';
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
  await Promise.all([
    User.init(),
    Project.init(),
    Issue.init(),
    Comment.init(),
    Activity.init(),
  ]);
});

beforeEach(async () => {
  await clearTestDb();
});

after(async () => {
  await stopTestDb();
});

test('Layer 6: Dashboard stats and activity endpoints aggregate accurately and respect access scope', async () => {
  const owner = await registerAndToken('Maya Lin', 'maya@trackforge.dev');
  const outsider = await registerAndToken('Other User', 'other@trackforge.dev');

  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({ name: 'Platform Core', key: 'CORE' });
  const project = projRes.body.data.project;

  await request(app)
    .post('/api/issues')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      title: 'Set up MongoDB indexes',
      project: project._id,
      assignee: owner.user._id,
      status: 'IN_PROGRESS',
      priority: 'HIGH',
    });

  await request(app)
    .post('/api/issues')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      title: 'Ship health check endpoint',
      project: project._id,
      assignee: owner.user._id,
      status: 'DONE',
      priority: 'LOW',
    });

  const statsRes = await request(app)
    .get('/api/dashboard/stats')
    .set('Authorization', `Bearer ${owner.token}`);

  assert.equal(statsRes.statusCode, 200);
  const stats = statsRes.body.data;
  assert.equal(stats.totals.projects, 1);
  assert.equal(stats.totals.activeProjects, 1);
  assert.equal(stats.totals.issues, 2);
  assert.equal(stats.totals.openIssues, 1);
  assert.equal(stats.totals.inProgressIssues, 1);
  assert.equal(stats.totals.doneIssues, 1);
  assert.equal(stats.byStatus.IN_PROGRESS, 1);
  assert.equal(stats.byStatus.DONE, 1);
  assert.equal(stats.byPriority.HIGH, 1);
  assert.equal(stats.byPriority.LOW, 1);
  assert.equal(stats.myAssignedCount, 1);
  assert.equal(stats.projectProgress[0].completionRate, 50);

  const actRes = await request(app)
    .get('/api/dashboard/activity?limit=10')
    .set('Authorization', `Bearer ${owner.token}`);

  assert.equal(actRes.statusCode, 200);
  assert.equal(actRes.body.data.activities.length, 3); // 1 project + 2 issues
  assert.equal(actRes.body.data.activities[0].actor.email, 'maya@trackforge.dev');
  assert.equal(actRes.body.data.activities[0].project.key, 'CORE');

  // Outsider sees empty workspace stats & 403 on scoped project stats
  const outsiderStats = await request(app)
    .get('/api/dashboard/stats')
    .set('Authorization', `Bearer ${outsider.token}`);
  assert.equal(outsiderStats.statusCode, 200);
  assert.equal(outsiderStats.body.data.totals.issues, 0);

  const outsiderScoped = await request(app)
    .get('/api/dashboard/stats?project=CORE')
    .set('Authorization', `Bearer ${outsider.token}`);
  assert.equal(outsiderScoped.statusCode, 403);
});
