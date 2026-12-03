const assert = require('node:assert/strict');
const test = require('node:test');
const request = require('supertest');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase, getDatabase } = require('../db/database');
const { app, initializeApp } = require('../server');

initializeApp();

test('admin role revocation rolls back if standard-role assignment fails', async () => {
  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({
      email: 'admin@platform.local',
      password: 'SuperAdmin@2026Secure!',
      isAdminLogin: true
    });
  assert.equal(login.status, 200);

  const created = await request(app)
    .post('/api/v1/admin/admins')
    .set('Authorization', `Bearer ${login.body.token}`)
    .send({
      email: 'atomic-revocation@example.com',
      password: 'AtomicRevocation@2026Secure!',
      firstName: 'Atomic',
      lastName: 'Revocation',
      role: 'support_admin'
    });
  assert.equal(created.status, 201);

  const db = getDatabase();
  const userId = created.body.admin.id;
  const adminUserId = login.body.user.id;
  const rolesToEnsure = ['super_admin', 'support_admin', 'auditor'];
  const insertRole = db.prepare(`
    INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by, assigned_at)
    VALUES (?, ?, ?, ?)
  `);
  for (const roleName of rolesToEnsure) {
    const role = db.prepare(`SELECT id FROM roles WHERE name = ?`).get(roleName);
    insertRole.run(userId, role.id, adminUserId, new Date().toISOString());
  }

  const beforeRoles = db.prepare(`
    SELECT r.name FROM user_roles ur
    JOIN roles r ON r.id = ur.role_id
    WHERE ur.user_id = ? ORDER BY r.name
  `).all(userId).map(role => role.name);
  const userRole = db.prepare(`SELECT id FROM roles WHERE name = 'user'`).get();
  db.exec(`
    CREATE TRIGGER fail_standard_role_assignment
    BEFORE INSERT ON user_roles
    WHEN NEW.role_id = '${userRole.id}'
    BEGIN
      SELECT RAISE(ABORT, 'simulated role assignment failure');
    END;
  `);

  try {
    const response = await request(app)
      .delete(`/api/v1/admin/admins/${userId}`)
      .set('Authorization', `Bearer ${login.body.token}`);

    assert.equal(response.status, 500);
    const afterRoles = db.prepare(`
      SELECT r.name FROM user_roles ur
      JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = ? ORDER BY r.name
    `).all(userId).map(role => role.name);
    assert.deepEqual(afterRoles, beforeRoles);
  } finally {
    db.exec(`DROP TRIGGER IF EXISTS fail_standard_role_assignment`);
    db.prepare(`DELETE FROM users WHERE id = ?`).run(userId);
  }
});

test.after(() => {
  closeDatabase();
});
