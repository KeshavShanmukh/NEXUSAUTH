const assert = require('node:assert/strict');
const request = require('supertest');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase } = require('../db/database');
const { app, initializeApp } = require('../server');

initializeApp();

test('administrator creation rejects weak passwords and malformed fields', async () => {
  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'admin@platform.local', password: 'SuperAdmin@2026Secure!', isAdminLogin: true });
  assert.equal(login.status, 200);

  const invalidAccounts = [
    { email: 'support-new@example.com', password: 'short-pass', role: 'support_admin' },
    { email: 'not-an-email', password: 'StrongAdminPassword123!', role: 'support_admin' },
    { email: 42, password: 'StrongAdminPassword123!', role: 'support_admin' },
    { email: 'support-new@example.com', password: 'StrongAdminPassword123!', role: 'support_admin', firstName: 42 }
  ];

  for (const account of invalidAccounts) {
    const response = await request(app)
      .post('/api/v1/admin/admins')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send(account);
    assert.equal(response.status, 400);
  }
});

test.after(() => {
  closeDatabase();
});
