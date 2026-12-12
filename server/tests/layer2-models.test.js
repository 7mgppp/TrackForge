import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestDb, clearTestDb, stopTestDb } from './helpers/testDb.js';
import { User, Project, Issue, Comment, Activity } from '../src/models/index.js';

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

test('Layer 2: User hashes password, hides password in JSON, and enforces unique email', async () => {
  const user = await User.create({
    name: 'Maya Lin',
    email: 'Maya@TrackForge.dev',
    password: 'StrongPassword123!',
  });

  assert.equal(user.email, 'maya@trackforge.dev');
  assert.equal(user.role, 'MEMBER');
  assert.equal(user.toJSON().password, undefined);

  const fetchedWithPassword = await User.findById(user._id).select('+password');
  assert.notEqual(fetchedWithPassword.password, 'StrongPassword123!');
  assert.equal(await fetchedWithPassword.comparePassword('StrongPassword123!'), true);
  assert.equal(await fetchedWithPassword.comparePassword('wrong-password'), false);

  await assert.rejects(
    () =>
      User.create({
        name: 'Duplicate User',
        email: 'maya@trackforge.dev',
        password: 'AnotherPassword123!',
      }),
    (err) => err.code === 11000
  );
});

test('Layer 2: Project, Issue, Comment, and Activity enforce refs, enums, and unique keys', async () => {
  const user = await User.create({
    name: 'Daniel Park',
    email: 'daniel@trackforge.dev',
    password: 'StrongPassword123!',
    role: 'ADMIN',
  });

  const project = await Project.create({
    name: 'Core Platform API',
    key: 'tf',
    owner: user._id,
    members: [user._id],
  });

  assert.equal(project.key, 'TF');
  assert.equal(project.status, 'ACTIVE');
  assert.equal(project.toJSON().issueCounter, undefined);

  const issue = await Issue.create({
    title: 'Implement JWT middleware',
    issueKey: 'TF-101',
    project: project._id,
    reporter: user._id,
    assignee: user._id,
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    labels: ['Auth', 'Security'],
  });

  assert.equal(issue.issueKey, 'TF-101');
  assert.equal(issue.status, 'IN_PROGRESS');

  await assert.rejects(
    () =>
      Issue.create({
        title: 'Invalid enum issue',
        issueKey: 'TF-102',
        project: project._id,
        reporter: user._id,
        status: 'INVALID_STATUS',
      }),
    (err) => err.name === 'ValidationError'
  );

  const comment = await Comment.create({
    issue: issue._id,
    author: user._id,
    content: 'Looks solid.',
  });
  assert.equal(comment.content, 'Looks solid.');

  const activity = await Activity.create({
    actor: user._id,
    project: project._id,
    issue: issue._id,
    action: 'ISSUE_CREATED',
    metadata: { issueKey: issue.issueKey },
  });
  assert.equal(activity.action, 'ISSUE_CREATED');
  assert.ok(activity.createdAt instanceof Date);
  assert.equal(activity.updatedAt, undefined);
});
