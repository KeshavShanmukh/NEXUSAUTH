const assert = require('node:assert/strict');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';

const authService = require('../services/authService');

test('registration rejects malformed payloads as client errors', async () => {
  const invalidRegistrations = [
    { email: 42, password: 'StrongPassword123!' },
    { email: 'not-an-email', password: 'StrongPassword123!' },
    { email: 'valid@example.com', password: 'StrongPassword123!', firstName: 42 },
    { email: 'valid@example.com', password: 'short' }
  ];

  for (const registration of invalidRegistrations) {
    await assert.rejects(authService.register(registration), error => error.statusCode === 400);
  }
});
