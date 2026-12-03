const assert = require('node:assert/strict');
const request = require('supertest');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase, getDatabase } = require('../db/database');
const { app, initializeApp } = require('../server');

initializeApp();

test('invalid job-match input is rejected before quota is consumed', async () => {
  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'freeuser@example.com', password: 'UserPassword123!' });
  assert.equal(login.status, 200);

  const db = getDatabase();
  const usedBefore = db.prepare(`
    SELECT COALESCE(SUM(units_used), 0) AS used
    FROM usage_summaries
    WHERE user_id = ? AND feature_name = 'job_matching'
  `).get(login.body.user.id).used;

  const invalidInputs = [
    {},
    { jobDescription: 12 },
    { jobDescription: '   ' },
    { jobDescription: 'valid description', targetRole: [] },
    { jobDescription: 'x'.repeat(20001) }
  ];

  for (const input of invalidInputs) {
    const response = await request(app)
      .post('/api/v1/jobs/match')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send(input);
    assert.equal(response.status, 400);
  }

  const usedAfter = db.prepare(`
    SELECT COALESCE(SUM(units_used), 0) AS used
    FROM usage_summaries
    WHERE user_id = ? AND feature_name = 'job_matching'
  `).get(login.body.user.id).used;
  assert.equal(usedAfter, usedBefore);

  const validResponse = await request(app)
    .post('/api/v1/jobs/match')
    .set('Authorization', `Bearer ${login.body.token}`)
    .send({
      jobDescription: 'Seeking an engineer with Node.js and distributed systems experience.',
      targetRole: 'Backend Engineer'
    });
  assert.equal(validResponse.status, 200);

  const usedAfterValid = db.prepare(`
    SELECT COALESCE(SUM(units_used), 0) AS used
    FROM usage_summaries
    WHERE user_id = ? AND feature_name = 'job_matching'
  `).get(login.body.user.id).used;
  assert.equal(usedAfterValid, usedBefore + 1);
});

test.after(() => {
  closeDatabase();
});
