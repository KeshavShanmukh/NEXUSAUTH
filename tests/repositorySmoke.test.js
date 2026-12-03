const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const packageJson = require(path.join(root, 'package.json'));

test('project exposes production lifecycle scripts', () => {
  assert.equal(typeof packageJson.scripts.start, 'string');
  assert.equal(typeof packageJson.scripts.build, 'string');
  assert.equal(typeof packageJson.scripts.test, 'string');
});

test('application entry point and route modules are present', () => {
  assert.equal(fs.existsSync(path.join(root, 'server.js')), true);
  for (const route of ['authRoutes.js', 'adminRoutes.js', 'usageRoutes.js']) {
    assert.equal(fs.existsSync(path.join(root, 'routes', route)), true, `${route} is missing`);
  }
});

test('secret-bearing runtime files are excluded from the repository', () => {
  const gitignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
  assert.match(gitignore, /^\.env$/m);
  assert.match(gitignore, /^\.env\.\*$/m);
  assert.equal(fs.existsSync(path.join(root, '.env')), false);
  assert.equal(fs.existsSync(path.join(root, '.env.local')), false);
});

test('production configuration rejects missing or weak secrets', () => {
  const env = { ...process.env, NODE_ENV: 'production' };
  env.JWT_SECRET = 'short';
  delete env.COOKIE_SECRET;
  delete env.WEBHOOK_SECRET;

  const result = spawnSync(process.execPath, ['-e', "require('./config')"], {
    cwd: root,
    env,
    encoding: 'utf8'
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /JWT_SECRET, COOKIE_SECRET, WEBHOOK_SECRET/);
});

test('production configuration rejects development fallback secrets', () => {
  const result = spawnSync(process.execPath, ['-e', "require('./config')"], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      JWT_SECRET: 'fallback_development_secret_only_change_in_production',
      COOKIE_SECRET: 'cookie-secret-with-at-least-thirty-two-characters',
      WEBHOOK_SECRET: 'webhook-secret-with-at-least-thirty-two-characters'
    },
    encoding: 'utf8'
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /JWT_SECRET/);
});

test('production configuration accepts explicitly configured strong secrets', () => {
  const result = spawnSync(process.execPath, ['-e', "require('./config')"], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      JWT_SECRET: 'jwt-secret-with-at-least-thirty-two-characters',
      COOKIE_SECRET: 'cookie-secret-with-at-least-thirty-two-characters',
      WEBHOOK_SECRET: 'webhook-secret-with-at-least-thirty-two-characters'
    },
    encoding: 'utf8'
  });

  assert.equal(result.status, 0, result.stderr);
});
