const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const adminViewSource = fs.readFileSync(
  path.join(__dirname, '..', 'public', 'js', 'adminView.js'),
  'utf8'
);

test('audit details render actor fields and JSON as text-safe content', () => {
  const jsonPreview = { textContent: '' };
  const modalBody = {
    innerHTML: '',
    querySelector(selector) {
      assert.equal(selector, '.json-preview');
      return jsonPreview;
    }
  };
  const modalTitle = { innerHTML: '' };
  let modalActivated = false;
  const modal = {
    classList: {
      add(className) {
        assert.equal(className, 'active');
        modalActivated = true;
      }
    }
  };
  const elements = {
    'app-modal': modal,
    'modal-title': modalTitle,
    'modal-body': modalBody
  };
  const context = {
    document: {
      getElementById(id) {
        return elements[id];
      }
    }
  };
  vm.runInNewContext(`${adminViewSource}\nglobalThis.AdminView = AdminView;`, context);

  const details = { targetEmail: '<img src=x onerror=alert(1)>' };
  const adminView = context.AdminView;
  adminView.auditLogsList = [{
    correlation_id: 'corr-123',
    actor_email: '<svg onload=alert(1)>',
    actor_id: 'actor-123',
    created_at: '2025-01-01T00:00:00.000Z',
    details
  }];

  adminView.showAuditDetails(0);

  assert.match(modalBody.innerHTML, /&lt;svg onload=alert\(1\)&gt;/);
  assert.doesNotMatch(modalBody.innerHTML, /<img|<svg/);
  assert.equal(jsonPreview.textContent, JSON.stringify(details, null, 2));
  assert.equal(modalActivated, true);
});
