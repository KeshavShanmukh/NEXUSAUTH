const assert = require('node:assert/strict');
const test = require('node:test');
const { errorHandler } = require('../middleware/errorHandler');

test('error handler labels client validation errors as bad requests', () => {
  const res = {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };

  errorHandler(
    Object.assign(new Error('Invalid input'), { statusCode: 400 }),
    { correlationId: 'corr_test' },
    res,
    () => {}
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error.code, 'BAD_REQUEST');
  assert.equal(res.body.error.message, 'Invalid input');
});
