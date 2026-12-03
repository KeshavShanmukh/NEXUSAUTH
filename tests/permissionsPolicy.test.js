const assert = require('node:assert/strict');
const test = require('node:test');
const request = require('supertest');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase } = require('../db/database');
const { app, initializeApp } = require('../server');

initializeApp();

test('responses disable sensitive browser capabilities', async () => {
  const response = await request(app).get('/health');
  assert.equal(
    response.headers['permissions-policy'],
    'camera=(), microphone=(), geolocation=()'
  );
});

test.after(() => {
  closeDatabase();
});
