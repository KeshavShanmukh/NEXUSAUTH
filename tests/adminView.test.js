const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const adminViewSource = fs.readFileSync(
  path.join(__dirname, '..', 'public', 'js', 'adminView.js'),
  'utf8'
);

test('admin quota action does not execute user email as inline JavaScript', () => {
  const email = `attacker'"><img src=x onerror=alert(1)>@example.com`;
  const listeners = {};
  const quotaButton = {
    dataset: { userId: 'user-123', userEmail: email },
    addEventListener(event, callback) {
      listeners[event] = callback;
    }
  };
  const content = {
    innerHTML: '',
    querySelectorAll(selector) {
      assert.equal(selector, '.js-quota-override');
      return [quotaButton];
    }
  };
  const context = {
    document: {
      getElementById(id) {
        assert.equal(id, 'admin-tab-content');
        return content;
      }
    }
  };
  vm.runInNewContext(`${adminViewSource}\nglobalThis.AdminView = AdminView;`, context);

  const adminView = context.AdminView;
  adminView.usersList = [{
    id: 'user-123',
    email,
    firstName: 'Test',
    lastName: 'User',
    roles: ['user'],
    status: 'active',
    createdAt: '2025-01-01T00:00:00.000Z'
  }];
  let modalArgs;
  adminView.showQuotaOverrideModal = (userId, userEmail) => {
    modalArgs = [userId, userEmail];
  };

  adminView.renderUsersTab();

  assert.match(content.innerHTML, /data-user-email="attacker&#39;&quot;&gt;&lt;img/);
  assert.doesNotMatch(content.innerHTML, /onclick="AdminView\.showQuotaOverrideModal/);
  listeners.click();
  assert.equal(modalArgs[0], 'user-123');
  assert.equal(modalArgs[1], email);
});
