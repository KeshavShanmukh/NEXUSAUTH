const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');

test('workspace marks expired sessions inactive and omits their revoke action', () => {
  const content = { innerHTML: '', style: {} };
  const loading = { style: {} };
  const source = fs.readFileSync(path.join(root, 'public', 'js', 'userView.js'), 'utf8');
  const userView = vm.runInNewContext(`${source}\nUserView;`, {
    State: {
      user: { firstName: 'Alex', email: 'alex@example.com' },
      userQuotas: { quotas: [], plan: { id: 'free', name: 'Free Tier' }, period: {} },
      userResumes: []
    },
    document: {
      getElementById: id => ({ 'user-content': content, 'user-loading': loading })[id] || null
    }
  });
  const now = Date.now();
  userView.usageSummary = { recentEvents: [] };
  userView.sessions = [
    {
      id: 'expired-session',
      is_revoked: 0,
      expires_at: new Date(now - 60_000).toISOString(),
      last_active_at: new Date(now - 120_000).toISOString(),
      user_agent: 'Expired browser',
      ip_address: '127.0.0.1'
    },
    {
      id: 'active-session',
      is_revoked: 0,
      expires_at: new Date(now + 60_000).toISOString(),
      last_active_at: new Date(now).toISOString(),
      user_agent: 'Active browser',
      ip_address: '127.0.0.1'
    }
  ];

  userView.renderContent();

  assert.ok(content.innerHTML.includes('<span class="badge badge-suspended">Expired</span>'));
  assert.ok(content.innerHTML.includes('onclick="UserView.revokeSession(\'active-session\')"'));
  assert.ok(!content.innerHTML.includes('onclick="UserView.revokeSession(\'expired-session\')"'));
});
