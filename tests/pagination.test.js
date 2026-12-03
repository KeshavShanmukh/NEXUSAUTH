const assert = require('node:assert/strict');
const test = require('node:test');
const { parsePagination } = require('../utils/pagination');

test('pagination inputs use defaults and stay within safe bounds', () => {
  assert.deepEqual(parsePagination(undefined, undefined, 20), { limit: 20, offset: 0 });
  assert.deepEqual(parsePagination('250', '-3'), { limit: 100, offset: 0 });
  assert.deepEqual(parsePagination('not-a-number', '1000001'), { limit: 50, offset: 1_000_000 });
  assert.deepEqual(parsePagination('0', '2.5'), { limit: 50, offset: 0 });
});
