import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { Activity, Comment, Issue, Project, User } from '../src/models/index.js';
import { signAccessToken } from '../src/utils/jwt.js';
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

test('Targeted Updates: BACKLOG status works across issues, project detail, and dashboard stats', async () => {
  const owner = await registerAndToken('Maya Lin', 'maya@trackforge.dev');

  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({ name: 'Web Studio', key: 'WEB' });
  const project = projRes.body.data.project;

  const createRes = await request(app)
    .post('/api/issues')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      title: 'Explore offline sync queue',
      project: project._id,
      status: 'BACKLOG',
      priority: 'LOW',
    });

  assert.equal(createRes.statusCode, 201);
  assert.equal(createRes.body.data.issue.status, 'BACKLOG');

  const filterRes = await request(app)
    .get('/api/issues?status=BACKLOG')
    .set('Authorization', `Bearer ${owner.token}`);
  assert.equal(filterRes.statusCode, 200);
  assert.equal(filterRes.body.data.issues.length, 1);

  const projectDetail = await request(app)
    .get(`/api/projects/${project._id}`)
    .set('Authorization', `Bearer ${owner.token}`);
  assert.equal(projectDetail.statusCode, 200);
  assert.equal(projectDetail.body.data.project.issueCounts.byStatus.BACKLOG, 1);
  assert.equal(projectDetail.body.data.project.issueCounts.total, 1);

  const statsRes = await request(app)
    .get('/api/dashboard/stats')
    .set('Authorization', `Bearer ${owner.token}`);
  assert.equal(statsRes.statusCode, 200);
  assert.equal(statsRes.body.data.byStatus.BACKLOG, 1);
  assert.equal(statsRes.body.data.totals.openIssues, 1);
});

test('Targeted Updates: validateAssignee allows project owner/members and rejects outsiders or missing users with 400', async () => {
  const owner = await registerAndToken('Maya Lin', 'maya@trackforge.dev');
  const member = await registerAndToken('Daniel Park', 'daniel@trackforge.dev');
  const outsider = await registerAndToken('External User', 'outsider@trackforge.dev');

  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      name: 'Core API',
      key: 'API',
      members: [member.user._id],
    });
  const project = projRes.body.data.project;

  // Reject creating issue assigned to non-member outsider (400)
  const badCreateOutsider = await request(app)
    .post('/api/issues')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      title: 'Invalid outsider assignment',
      project: project._id,
      assignee: outsider.user._id,
    });
  assert.equal(badCreateOutsider.statusCode, 400);
  assert.equal(badCreateOutsider.body.error.code, 'ASSIGNEE_NOT_PROJECT_MEMBER');

  // Reject creating issue assigned to nonexistent user ID (400)
  const fakeUserId = new mongoose.Types.ObjectId().toString();
  const badCreateFake = await request(app)
    .post('/api/issues')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      title: 'Invalid missing user assignment',
      project: project._id,
      assignee: fakeUserId,
    });
  assert.equal(badCreateFake.statusCode, 400);
  assert.equal(badCreateFake.body.error.code, 'INVALID_ASSIGNEE');

  // Valid assignment to project member succeeds
  const okCreate = await request(app)
    .post('/api/issues')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      title: 'Valid member assignment',
      project: project._id,
      assignee: member.user._id,
    });
  assert.equal(okCreate.statusCode, 201);
  const issueKey = okCreate.body.data.issue.issueKey;

  // Valid reassignment to project owner succeeds
  const okPatchOwner = await request(app)
    .patch(`/api/issues/${issueKey}`)
    .set('Authorization', `Bearer ${member.token}`)
    .send({ assignee: owner.user._id });
  assert.equal(okPatchOwner.statusCode, 200);
  assert.equal(okPatchOwner.body.data.issue.assignee._id, owner.user._id);

  // Reject reassigning issue to outsider (400)
  const badPatchOutsider = await request(app)
    .patch(`/api/issues/${issueKey}`)
    .set('Authorization', `Bearer ${owner.token}`)
    .send({ assignee: outsider.user._id });
  assert.equal(badPatchOutsider.statusCode, 400);
  assert.equal(badPatchOutsider.body.error.code, 'ASSIGNEE_NOT_PROJECT_MEMBER');

  // Unassigning (null) succeeds
  const okUnassign = await request(app)
    .patch(`/api/issues/${issueKey}`)
    .set('Authorization', `Bearer ${owner.token}`)
    .send({ assignee: null });
  assert.equal(okUnassign.statusCode, 200);
  assert.equal(okUnassign.body.data.issue.assignee, null);
});

test('Targeted Updates: GET /api/users requires auth, returns only safe fields, and blocks enumeration', async () => {
  const owner = await registerAndToken('Maya Lin', 'maya@trackforge.dev');
  const member = await registerAndToken('Daniel Park', 'daniel@trackforge.dev');
  const outsider = await registerAndToken('External User', 'outsider@trackforge.dev');

  // Unauthenticated rejected with 401
  const unauthRes = await request(app).get('/api/users');
  assert.equal(unauthRes.statusCode, 401);

  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      name: 'Core API',
      key: 'API',
      members: [member.user._id],
    });
  const project = projRes.body.data.project;

  // Member sees only self + shared-project collaborators (NOT outsider)
  const memberList = await request(app)
    .get('/api/users')
    .set('Authorization', `Bearer ${member.token}`);
  assert.equal(memberList.statusCode, 200);
  const memberVisibleEmails = memberList.body.data.users.map((u) => u.email).sort();
  assert.deepEqual(memberVisibleEmails, ['daniel@trackforge.dev', 'maya@trackforge.dev']);

  // Verify exact safe fields only (_id, name, email, avatar, role)
  const returnedKeys = Object.keys(memberList.body.data.users[0]).sort();
  assert.deepEqual(returnedKeys, ['_id', 'avatar', 'email', 'name', 'role']);

  // Outsider with no shared projects only sees self (cannot enumerate owner or member)
  const outsiderList = await request(app)
    .get('/api/users')
    .set('Authorization', `Bearer ${outsider.token}`);
  assert.equal(outsiderList.statusCode, 200);
  assert.deepEqual(
    outsiderList.body.data.users.map((u) => u.email),
    ['outsider@trackforge.dev']
  );

  // Project-scoped query works for members, returns 403 for outsiders
  const projectUsers = await request(app)
    .get(`/api/users?project=${project.key}`)
    .set('Authorization', `Bearer ${member.token}`);
  assert.equal(projectUsers.statusCode, 200);
  assert.equal(projectUsers.body.data.users.length, 2);

  const outsiderProjectUsers = await request(app)
    .get(`/api/users?project=${project.key}`)
    .set('Authorization', `Bearer ${outsider.token}`);
  assert.equal(outsiderProjectUsers.statusCode, 403);

  // ADMIN can view all workspace users (e.g. when creating projects / assigning teams)
  const adminUser = await User.create({
    name: 'Admin User',
    email: 'admin@trackforge.dev',
    password: 'Password123!',
    role: 'ADMIN',
  });
  const adminToken = signAccessToken(adminUser);

  const adminList = await request(app)
    .get('/api/users')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminList.statusCode, 200);
  assert.equal(adminList.body.data.users.length, 4);
});
