const assert = require('node:assert/strict');
const test = require('node:test');
const request = require('supertest');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase } = require('../db/database');
const { app, initializeApp } = require('../server');

initializeApp();

test('HSTS is enabled only in production', async () => {
  const testResponse = await request(app).get('/health');
  assert.equal(testResponse.headers['strict-transport-security'], undefined);

  process.env.NODE_ENV = 'production';
  const productionResponse = await request(app).get('/health');
  assert.equal(
    productionResponse.headers['strict-transport-security'],
    'max-age=31536000; includeSubDomains'
  );
  process.env.NODE_ENV = 'test';
});

test.after(() => {
  closeDatabase();
});
