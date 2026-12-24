import test from 'node:test';
import assert from 'node:assert/strict';
import { connectedApps, recognize, rememberApp } from '../src/project/connected.ts';

const browser = (saved = {}) => {
  globalThis.localStorage = {
    getItem: (key) => saved[key] ?? null,
    setItem: (key, value) => (saved[key] = value),
  };
};
const layout = (by, id = 'fjord-1234') => ({ id, draft: { by } });

test('a layout from a chat shows which app is connected', () => {
  browser();
  assert.deepEqual(connectedApps(), []);
  recognize({ id: 'waiting-1234' });
  recognize(layout(undefined));
  recognize(layout('Someone'));
  assert.deepEqual(connectedApps(), []);
  recognize(layout('Codex'));
  recognize(layout('Claude'));
  recognize(layout('Claude'));
  assert.deepEqual(connectedApps(), ['codex', 'claude']);
});

test('an imported file says nothing about the apps of its new owner', () => {
  browser();
  recognize(layout('Claude', 'copy-0123456789abcdef'));
  assert.deepEqual(connectedApps(), []);
});

test('the app used last comes first, and older layouts do not change that', () => {
  browser();
  rememberApp('claude-code');
  recognize(layout('Claude'));
  assert.deepEqual(connectedApps(), ['claude-code'], 'Claude Code also calls itself Claude');
  rememberApp('chatgpt');
  rememberApp('claude-code');
  recognize(layout('ChatGPT'));
  assert.deepEqual(connectedApps(), ['claude-code', 'chatgpt']);
});

test('a browser that refuses storage or holds an odd save still opens the dialog', () => {
  for (const odd of ['{', 'null', '5', '{"claude":"yes"}', '["mail",3]']) {
    browser({ 'layoutyard.apps': odd });
    assert.deepEqual(connectedApps(), [], odd);
  }
  browser({ 'layoutyard.apps': '{"claude":true,"codex":false}' });
  assert.deepEqual(connectedApps(), ['claude'], 'As the first release saved it');
  const refuse = () => {
    throw Error('SecurityError');
  };
  globalThis.localStorage = { getItem: refuse, setItem: refuse };
  recognize(layout('Claude'));
  rememberApp('codex');
  assert.deepEqual(connectedApps(), []);
});
