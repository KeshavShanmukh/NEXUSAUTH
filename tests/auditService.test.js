const assert = require('node:assert/strict');
const test = require('node:test');

process.env.DATABASE_PATH = ':memory:';

const { closeDatabase, getDatabase } = require('../db/database');
const { runMigrations } = require('../db/migrate');
const auditService = require('../services/auditService');

test('audit metadata redacts API keys regardless of key casing', () => {
  const db = getDatabase();
  runMigrations(db);

  auditService.logAdminAction({
    actionType: 'test.action',
    targetResource: 'test',
    details: {
      apiKey: 'sensitive-api-key',
      nested: { ApiKey: 'nested-sensitive-api-key' }
    }
  });

  const stored = db.prepare('SELECT details FROM admin_audit_events').get();
  assert.deepEqual(JSON.parse(stored.details), {
    apiKey: '[REDACTED]',
    nested: { ApiKey: '[REDACTED]' }
  });
});

test.after(() => {
  closeDatabase();
});
