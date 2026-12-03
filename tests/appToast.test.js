const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const appSource = fs.readFileSync(
  path.join(__dirname, '..', 'public', 'js', 'app.js'),
  'utf8'
);

test('toast messages are rendered as text rather than HTML', () => {
  const container = {
    children: [],
    appendChild(child) {
      this.children.push(child);
    }
  };
  const context = {
    document: {
      getElementById(id) {
        assert.equal(id, 'toast-container');
        return container;
      },
      createElement(tagName) {
        return {
          tagName,
          children: [],
          appendChild(child) {
            this.children.push(child);
          }
        };
      },
      createTextNode(text) {
        return { textContent: text };
      }
    },
    window: {
      addEventListener() {}
    },
    setTimeout() {}
  };
  vm.runInNewContext(`${appSource}\nglobalThis.App = App;`, context);

  const message = '<img src=x onerror=alert(1)>';
  context.App.showToast(message, 'error');

  const toast = container.children[0];
  assert.equal(toast.children[0].textContent, '✖');
  assert.equal(toast.children[1].textContent, ' ');
  assert.equal(toast.children[2].textContent, message);
});
