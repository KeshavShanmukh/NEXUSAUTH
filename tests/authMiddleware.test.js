const assert = require('node:assert/strict');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';

const jwt = require('jsonwebtoken');
const config = require('../config');
const { closeDatabase } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('invalid tokens remain 401 while database errors propagate', () => {
  const invalidResponse = createResponse();
  requireAuth(
    { headers: { authorization: 'Bearer invalid-token' }, correlationId: 'corr-test' },
    invalidResponse,
    () => assert.fail('invalid tokens must not continue')
  );
  assert.equal(invalidResponse.statusCode, 401);
  assert.equal(invalidResponse.body.error.code, 'INVALID_TOKEN');

  const token = jwt.sign({ userId: 'user-test' }, config.jwtSecret);
  const databaseResponse = createResponse();
  assert.throws(
    () => requireAuth(
      { headers: { authorization: `Bearer ${token}` }, correlationId: 'corr-test' },
      databaseResponse,
      () => assert.fail('database errors must not continue')
    ),
    /no such table: user_sessions/
  );
});

test.after(() => {
  closeDatabase();
});
