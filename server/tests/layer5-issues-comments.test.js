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

test('Layer 5: Issues CRUD, atomic keys, filtering, comments, and delete permissions', async () => {
  const owner = await registerAndToken('Maya Lin', 'maya@trackforge.dev');
  const member = await registerAndToken('Daniel Park', 'daniel@trackforge.dev');
  const outsider = await registerAndToken('External User', 'outsider@trackforge.dev');

  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      name: 'TrackForge Backend',
      key: 'TF',
      members: [member.user._id],
    });
  const project = projRes.body.data.project;

  // Create two issues -> sequential atomic keys TF-101, TF-102
  const issue1Res = await request(app)
    .post('/api/issues')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      title: 'Implement issue filtering',
      description: 'Support status, priority, assignee, and text filters.',
      project: project._id,
      assignee: member.user._id,
      priority: 'HIGH',
      labels: ['Backend'],
    });
  assert.equal(issue1Res.statusCode, 201);
  const issue1 = issue1Res.body.data.issue;
  assert.equal(issue1.issueKey, 'TF-101');
  assert.equal(issue1.status, 'TODO');

  const issue2Res = await request(app)
    .post('/api/issues')
    .set('Authorization', `Bearer ${member.token}`)
    .send({
      title: 'Add comment endpoints',
      project: 'TF',
      status: 'IN_PROGRESS',
      priority: 'URGENT',
    });
  assert.equal(issue2Res.statusCode, 201);
  assert.equal(issue2Res.body.data.issue.issueKey, 'TF-102');

  // Filter by status & priority
  const filtered = await request(app)
    .get('/api/issues?status=IN_PROGRESS&priority=URGENT')
    .set('Authorization', `Bearer ${owner.token}`);
  assert.equal(filtered.statusCode, 200);
  assert.equal(filtered.body.data.issues.length, 1);
  assert.equal(filtered.body.data.issues[0].issueKey, 'TF-102');

  // Outsider sees 0 issues in list and gets 403 on direct lookup
  const outsiderList = await request(app)
    .get('/api/issues')
    .set('Authorization', `Bearer ${outsider.token}`);
  assert.equal(outsiderList.body.data.issues.length, 0);

  const outsiderGet = await request(app)
    .get('/api/issues/TF-101')
    .set('Authorization', `Bearer ${outsider.token}`);
  assert.equal(outsiderGet.statusCode, 403);

  // Member transitions TF-101 status -> logs ISSUE_STATUS_CHANGED
  const patchRes = await request(app)
    .patch('/api/issues/TF-101')
    .set('Authorization', `Bearer ${member.token}`)
    .send({ status: 'IN_REVIEW' });
  assert.equal(patchRes.statusCode, 200);
  assert.equal(patchRes.body.data.issue.status, 'IN_REVIEW');

  // Comments: post and list
  const postComment = await request(app)
    .post('/api/issues/TF-101/comments')
    .set('Authorization', `Bearer ${member.token}`)
    .send({ content: 'Ready for code review.' });
  assert.equal(postComment.statusCode, 201);
  assert.equal(postComment.body.data.comment.author.email, 'daniel@trackforge.dev');

  const listComments = await request(app)
    .get('/api/issues/TF-101/comments')
    .set('Authorization', `Bearer ${owner.token}`);
  assert.equal(listComments.statusCode, 200);
  assert.equal(listComments.body.data.comments.length, 1);

  // Non-reporter non-owner member cannot delete owner's issue (TF-101)
  const forbiddenDel = await request(app)
    .delete('/api/issues/TF-101')
    .set('Authorization', `Bearer ${member.token}`);
  assert.equal(forbiddenDel.statusCode, 403);

  // Owner can delete TF-101 and its comments are cleaned up
  const ownerDel = await request(app)
    .delete('/api/issues/TF-101')
    .set('Authorization', `Bearer ${owner.token}`);
  assert.equal(ownerDel.statusCode, 200);
  assert.equal(await Comment.countDocuments({ issue: issue1._id }), 0);

  // Verify status-change, comment, and delete activities were recorded
  const actions = (await Activity.find({ project: project._id })).map((a) => a.action);
  assert.ok(actions.includes('ISSUE_STATUS_CHANGED'));
  assert.ok(actions.includes('COMMENT_ADDED'));
  assert.ok(actions.includes('ISSUE_DELETED'));
});
