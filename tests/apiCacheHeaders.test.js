const assert = require('node:assert/strict');
const test = require('node:test');
const request = require('supertest');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase } = require('../db/database');
const { app, initializeApp } = require('../server');

initializeApp();

test('API responses are not stored in browser or shared caches', async () => {
  const apiResponse = await request(app).get('/api/v1/usage/me/quotas');
  assert.equal(apiResponse.headers['cache-control'], 'no-store');

  const healthResponse = await request(app).get('/health');
  assert.equal(healthResponse.headers['cache-control'], undefined);
});

test.after(() => {
  closeDatabase();
});
