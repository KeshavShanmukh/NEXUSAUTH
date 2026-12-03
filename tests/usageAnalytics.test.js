const assert = require('node:assert/strict');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase, getDatabase } = require('../db/database');
const { seedDatabase } = require('../db/seed');
const usageService = require('../services/usageService');

seedDatabase();

test('active user analytics exclude failed logins but include successful logins', () => {
  const db = getDatabase();
  const user = db.prepare(`SELECT id, email FROM users WHERE email = ?`).get('support@platform.local');
  const baselineDau = usageService.getAdminPlatformAnalytics().users.dau;
  const eventId = 'analytics-login-activity-test';
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO auth_events
      (id, user_id, email, event_type, ip_address, user_agent, details, created_at)
    VALUES (?, ?, ?, 'login_failure', '', '', '{}', ?)
  `).run(eventId, user.id, user.email, createdAt);

  assert.equal(usageService.getAdminPlatformAnalytics().users.dau, baselineDau);

  db.prepare(`UPDATE auth_events SET event_type = 'login_success' WHERE id = ?`).run(eventId);
  assert.equal(usageService.getAdminPlatformAnalytics().users.dau, baselineDau + 1);
});

test.after(() => {
  closeDatabase();
});
