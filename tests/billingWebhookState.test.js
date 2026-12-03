const assert = require('node:assert/strict');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { closeDatabase, getDatabase } = require('../db/database');
const { seedDatabase } = require('../db/seed');
const billingService = require('../services/billingService');

seedDatabase();

test('subscription deletion webhook persists canceled state', () => {
  const db = getDatabase();
  const premiumUser = db.prepare(`SELECT id FROM users WHERE email = ?`).get('premiumuser@example.com');

  db.prepare(`
    UPDATE user_subscriptions
    SET cancel_at_period_end = 1, status = 'active'
    WHERE user_id = ?
  `).run(premiumUser.id);

  const result = billingService.processWebhookEvent({
    id: 'evt_subscription_deleted_test',
    type: 'customer.subscription.deleted',
    data: { userId: premiumUser.id }
  });

  assert.equal(result.status, 'processed');
  const subscription = db.prepare(`
    SELECT plan_id, status, cancel_at_period_end
    FROM user_subscriptions
    WHERE user_id = ?
  `).get(premiumUser.id);
  assert.equal(subscription.plan_id, 'free');
  assert.equal(subscription.status, 'canceled');
  assert.equal(subscription.cancel_at_period_end, 0);
});

test.after(() => {
  closeDatabase();
});
