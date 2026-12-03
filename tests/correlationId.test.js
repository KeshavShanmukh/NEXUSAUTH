const assert = require('node:assert/strict');
const test = require('node:test');
const { correlationIdMiddleware } = require('../middleware/errorHandler');

function runMiddleware(suppliedId) {
  const req = { headers: { 'x-correlation-id': suppliedId } };
  const responseHeaders = {};
  let nextCalled = false;

  correlationIdMiddleware(req, {
    setHeader(name, value) {
      responseHeaders[name] = value;
    }
  }, () => {
    nextCalled = true;
  });

  return { req, responseHeaders, nextCalled };
}

test('correlation middleware preserves valid client identifiers', () => {
  const { req, responseHeaders, nextCalled } = runMiddleware('web_client-123:abc');

  assert.equal(req.correlationId, 'web_client-123:abc');
  assert.equal(responseHeaders['X-Correlation-ID'], req.correlationId);
  assert.equal(nextCalled, true);
});

test('correlation middleware replaces unsafe or oversized identifiers', () => {
  for (const suppliedId of ['bad value', 'unsafe\r\nheader', 'x'.repeat(129), '']) {
    const { req, responseHeaders, nextCalled } = runMiddleware(suppliedId);

    assert.match(req.correlationId, /^corr_[0-9a-f-]{36}$/);
    assert.equal(responseHeaders['X-Correlation-ID'], req.correlationId);
    assert.equal(nextCalled, true);
  }
});
