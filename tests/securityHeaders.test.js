const assert = require('node:assert/strict');
const test = require('node:test');
const request = require('supertest');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase } = require('../db/database');
const { app, initializeApp } = require('../server');

initializeApp();

test('HTTP responses include browser security headers', async () => {
  const response = await request(app).get('/health');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  assert.equal(response.headers['x-frame-options'], 'DENY');
  assert.equal(response.headers['referrer-policy'], 'no-referrer');
  assert.equal(response.headers['x-powered-by'], undefined);
});

test.after(() => {
  closeDatabase();
});
