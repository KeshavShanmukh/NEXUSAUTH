const assert = require('node:assert/strict');
const test = require('node:test');
const request = require('supertest');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase, getDatabase } = require('../db/database');
const { app, initializeApp } = require('../server');

initializeApp();

test('resume creation validates title, target role, and content before quota consumption', async () => {
  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'freeuser@example.com', password: 'UserPassword123!' });
  assert.equal(login.status, 200);
  const db = getDatabase();
  const beforeSummary = db.prepare(`
    SELECT units_used
    FROM usage_summaries
    WHERE user_id = ? AND feature_name = 'resume_creation'
  `).get(login.body.user.id);
  const beforeUsed = beforeSummary ? beforeSummary.units_used : 0;

  const invalidTitle = await request(app)
    .post('/api/v1/resumes')
    .set('Authorization', `Bearer ${login.body.token}`)
    .send({ title: '   ', targetRole: 'Engineer', content: {} });
  assert.equal(invalidTitle.status, 400);
  assert.equal(invalidTitle.body.error.code, 'INVALID_RESUME_TITLE');

  const invalidTargetRole = await request(app)
    .post('/api/v1/resumes')
    .set('Authorization', `Bearer ${login.body.token}`)
    .send({ title: 'Valid title', targetRole: 'x'.repeat(121), content: {} });
  assert.equal(invalidTargetRole.status, 400);
  assert.equal(invalidTargetRole.body.error.code, 'INVALID_TARGET_ROLE');

  const invalidContent = await request(app)
    .post('/api/v1/resumes')
    .set('Authorization', `Bearer ${login.body.token}`)
    .send({ title: 'Valid title', targetRole: 'Engineer', content: 42 });
  assert.equal(invalidContent.status, 400);
  assert.equal(invalidContent.body.error.code, 'INVALID_RESUME_CONTENT');

  const summary = db.prepare(`
    SELECT units_used
    FROM usage_summaries
    WHERE user_id = ? AND feature_name = 'resume_creation'
  `).get(login.body.user.id);
  assert.equal(summary ? summary.units_used : 0, beforeUsed);
});

test.after(() => {
  closeDatabase();
});
