const assert = require('node:assert/strict');
const test = require('node:test');
const request = require('supertest');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase, getDatabase } = require('../db/database');
const { app, initializeApp } = require('../server');

initializeApp();

test('readiness reports database failures while liveness remains available', async () => {
  const ready = await request(app).get('/ready');
  assert.equal(ready.status, 200);
  assert.equal(ready.body.status, 'ready');

  const database = getDatabase();
  database.close();

  const notReady = await request(app).get('/ready');
  assert.equal(notReady.status, 503);
  assert.equal(notReady.body.status, 'not_ready');
  assert.equal(notReady.body.error.code, 'DATABASE_UNAVAILABLE');

  const live = await request(app).get('/health');
  assert.equal(live.status, 200);
  assert.equal(live.body.status, 'healthy');
});

test.after(() => {
  closeDatabase();
});
