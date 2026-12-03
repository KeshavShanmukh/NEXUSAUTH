const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const secretDefaults = {
  JWT_SECRET: 'fallback_development_secret_only_change_in_production',
  COOKIE_SECRET: 'cookie_secret_fallback_key',
  WEBHOOK_SECRET: 'whsec_test_secret_key_antigravity_99'
};
const nodeEnv = process.env.NODE_ENV || 'development';

if (nodeEnv === 'production') {
  const invalidSecrets = Object.entries(secretDefaults)
    .filter(([name, fallback]) => {
      const secret = process.env[name];
      return !secret || secret.trim().length < 32 || secret === fallback;
    })
    .map(([name]) => name);

  if (invalidSecrets.length > 0) {
    throw new Error(
      `Production requires ${invalidSecrets.join(', ')} to be set to secrets of at least 32 characters.`
    );
  }
}

module.exports = {
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv,
  jwtSecret: process.env.JWT_SECRET || secretDefaults.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  cookieSecret: process.env.COOKIE_SECRET || secretDefaults.COOKIE_SECRET,
  get dbPath() {
    return process.env.DATABASE_PATH || path.resolve(__dirname, '../data/platform.db');
  },
  adminInitialEmail: process.env.ADMIN_INITIAL_EMAIL || 'admin@platform.local',
  adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD || 'SuperAdmin@2026Secure!',
  webhookSecret: process.env.WEBHOOK_SECRET || secretDefaults.WEBHOOK_SECRET,
  security: {
    maxLoginAttempts: 5,
    lockoutDurationMinutes: 15,
    sessionExpiryHours: 24,
    passwordResetExpiryMinutes: 60,
    emailVerificationExpiryHours: 48,
    rateLimitWindowMs: 15 * 60 * 1000,
    rateLimitMaxRequests: 100
  }
};
