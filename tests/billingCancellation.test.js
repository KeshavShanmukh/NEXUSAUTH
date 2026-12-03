const assert = require('node:assert/strict');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase, getDatabase } = require('../db/database');
const { seedDatabase } = require('../db/seed');
const billingService = require('../services/billingService');

seedDatabase();

test('subscription cancellation rejects missing subscriptions and is idempotent', () => {
  const db = getDatabase();
  const missingUserId = 'usr_missing_subscription';

  assert.throws(
    () => billingService.cancelSubscription(missingUserId),
    error => error.statusCode === 404 && error.message === 'No active subscription found'
  );

  const premiumUser = db.prepare(`SELECT id FROM users WHERE email = ?`).get('premiumuser@example.com');
  const first = billingService.cancelSubscription(premiumUser.id);
  assert.equal(first.success, true);
  assert.equal(first.alreadyScheduled, false);

  const second = billingService.cancelSubscription(premiumUser.id);
  assert.equal(second.success, true);
  assert.equal(second.alreadyScheduled, true);

  const stored = db.prepare(`
    SELECT cancel_at_period_end
    FROM user_subscriptions
    WHERE user_id = ?
  `).get(premiumUser.id);
  assert.equal(stored.cancel_at_period_end, 1);
});

test.after(() => {
  closeDatabase();
});
