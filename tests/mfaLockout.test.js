const assert = require('node:assert/strict');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase, getDatabase } = require('../db/database');
const { seedDatabase } = require('../db/seed');
const authService = require('../services/authService');
const db = getDatabase();

seedDatabase(db);
db.prepare(`UPDATE users SET mfa_enabled = 1, mfa_secret = ? WHERE email = ?`)
  .run('totp-secret', 'freeuser@example.com');

test('repeated invalid MFA codes trigger the existing account lockout', async () => {
  for (let attempt = 1; attempt < 5; attempt += 1) {
    await assert.rejects(
      authService.login({
        email: 'freeuser@example.com',
        password: 'UserPassword123!',
        mfaCode: 'wrong-code'
      }),
      error => error.statusCode === 401
    );
  }

  await assert.rejects(
    authService.login({
      email: 'freeuser@example.com',
      password: 'UserPassword123!',
      mfaCode: 'wrong-code'
    }),
    error => error.statusCode === 423
  );

  const user = db.prepare(`SELECT failed_login_attempts, locked_until FROM users WHERE email = ?`)
    .get('freeuser@example.com');
  assert.equal(user.failed_login_attempts, 5);
  assert.ok(user.locked_until);
});

test.after(() => {
  closeDatabase();
});
