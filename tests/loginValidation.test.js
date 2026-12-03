const assert = require('node:assert/strict');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';

const authService = require('../services/authService');

test('login rejects malformed credential payloads as client errors', async () => {
  const invalidLogins = [
    { email: 42, password: 'anything' },
    { email: 'user@example.com', password: 42 },
    { email: '', password: 'anything' },
    { email: 'user@example.com', password: 'anything', mfaCode: {} }
  ];

  for (const credentials of invalidLogins) {
    await assert.rejects(authService.login(credentials), error => error.statusCode === 400);
  }
});
