const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

const seedModulePath = path.join(__dirname, '..', 'db', 'seed.js');

test('database seeding is refused in production mode', () => {
  const childCode = `
    const { seedDatabase } = require(${JSON.stringify(seedModulePath)});
    try {
      seedDatabase({});
      process.exitCode = 1;
    } catch (error) {
      console.log(error.message);
    }
  `;
  const result = spawnSync(process.execPath, ['-e', childCode], {
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'production' }
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Database seeding is disabled in production/);
});
