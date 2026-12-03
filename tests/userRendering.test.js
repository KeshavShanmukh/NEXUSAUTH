const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const payload = '<img src=x onerror=alert(1)>';
const escapedPayload = '&lt;img src=x onerror=alert(1)&gt;';

test('navigation renders profile identity as text', () => {
  const nav = { innerHTML: '' };
  const context = {
    State: {
      isAuthenticated: true,
      isAdmin: false,
      user: { firstName: payload, email: 'user@example.com', roles: ['user'] }
    },
    document: { getElementById: () => nav },
    window: { addEventListener() {} }
  };
  const source = fs.readFileSync(path.join(root, 'public', 'js', 'app.js'), 'utf8');
  const app = vm.runInNewContext(`${source}\nApp;`, context);

  app.renderNav();

  assert.ok(nav.innerHTML.includes(escapedPayload));
  assert.ok(!nav.innerHTML.includes(payload));
});

test('workspace renders profile and plan names as text', () => {
  const content = { innerHTML: '', style: {} };
  const loading = { style: {} };
  const state = {
    user: { firstName: payload, email: 'user@example.com' },
    userQuotas: { quotas: [], plan: { id: 'free', name: payload }, period: {} },
    userResumes: []
  };
  const context = {
    State: state,
    document: {
      getElementById: id => ({ 'user-content': content, 'user-loading': loading })[id] || null
    }
  };
  const source = fs.readFileSync(path.join(root, 'public', 'js', 'userView.js'), 'utf8');
  const userView = vm.runInNewContext(`${source}\nUserView;`, context);
  userView.usageSummary = { recentEvents: [] };
  userView.sessions = [];

  userView.renderContent();

  assert.ok(content.innerHTML.includes(`Hello, ${escapedPayload}!`));
  assert.ok(content.innerHTML.includes(`<span class="badge badge-plan">${escapedPayload}</span>`));
  assert.ok(!content.innerHTML.includes(payload));
});
