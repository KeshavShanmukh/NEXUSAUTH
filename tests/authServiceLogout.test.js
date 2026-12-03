const assert = require('node:assert/strict');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';

const { closeDatabase } = require('../db/database');
const authService = require('../services/authService');

test('logout propagates session revocation database failures', () => {
  const database = authService.db;
  authService.db = {
    prepare() {
      return {
        run() {
          throw new Error('database write failed');
        }
      };
    }
  };

  try {
    assert.throws(() => authService.logout('test-token', 'user-test'), /database write failed/);
  } finally {
    authService.db = database;
  }
});

test.after(() => {
  closeDatabase();
});
