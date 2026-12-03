const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');

test('admin analytics escapes user-controlled feature names', () => {
  const payload = '<img src=x onerror=alert(1)>';
  const target = { innerHTML: '' };
  const source = fs.readFileSync(path.join(root, 'public', 'js', 'adminView.js'), 'utf8');
  const adminView = vm.runInNewContext(`${source}\nAdminView;`, {
    document: { getElementById: () => target }
  });
  adminView.analytics = {
    users: { totalRegistered: 0, activeStatus: 0, suspended: 0, dau: 0, wau: 0, mau: 0 },
    authentication: { totalLogins: 0, totalAuthFailures: 0 },
    features: { resumesGenerated: 0, totalResumesStored: 0 },
    aiMetrics: {
      totalAiRequests: 0,
      successfulAiRequests: 0,
      failedAiRequests: 0,
      totalEstimatedCostDollars: 0,
      totalTokensConsumed: 0,
      avgProcessingTimeMs: 0
    },
    system: { errorRatePercent: 0, failedOperations: 0, totalOperations: 0 },
    dailyTrend: [],
    featureBreakdown: [{
      feature_name: payload,
      total_requests: 1,
      successful: 1,
      failed: 0,
      cost: 0
    }]
  };

  adminView.renderAnalyticsTab();

  assert.ok(target.innerHTML.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!target.innerHTML.includes(payload));
});
