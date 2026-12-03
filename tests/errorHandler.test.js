const assert = require('node:assert/strict');
const test = require('node:test');
const { errorHandler } = require('../middleware/errorHandler');

function invokeErrorHandler(error) {
  const response = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
  errorHandler(error, { correlationId: 'corr-test' }, response, () => {});
  return response;
}

test('production responses hide internal error details but preserve client errors', t => {
  const previousNodeEnv = process.env.NODE_ENV;
  t.after(() => {
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
  });
  process.env.NODE_ENV = 'production';

  const internalError = new Error('SQL query failed: sensitive database detail');
  internalError.statusCode = 500;
  internalError.code = 'SQLITE_ERROR';
  internalError.details = { query: 'SELECT secret FROM users' };
  const internalResponse = invokeErrorHandler(internalError);

  assert.equal(internalResponse.statusCode, 500);
  assert.equal(internalResponse.body.error.code, 'INTERNAL_SERVER_ERROR');
  assert.equal(internalResponse.body.error.message, 'An unexpected error occurred.');
  assert.equal('details' in internalResponse.body.error, false);
  assert.equal('stack' in internalResponse.body.error, false);

  const clientError = new Error('Email is required');
  clientError.statusCode = 400;
  clientError.details = { field: 'email' };
  const clientResponse = invokeErrorHandler(clientError);

  assert.equal(clientResponse.statusCode, 400);
  assert.equal(clientResponse.body.error.message, 'Email is required');
  assert.deepEqual(clientResponse.body.error.details, { field: 'email' });
});
