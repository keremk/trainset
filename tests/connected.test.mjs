import test from 'node:test';
import assert from 'node:assert/strict';
import { connectedApps, recognize, setConnected } from '../src/project/connected.ts';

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
  assert.deepEqual(connectedApps(), ['claude', 'codex']);
});

test('an imported file says nothing about the apps of its new owner', () => {
  browser();
  recognize(layout('Claude', 'copy-0123456789abcdef'));
  assert.deepEqual(connectedApps(), []);
});

test('what the owner said outlives what the layouts suggest', () => {
  browser();
  setConnected('claude-code', true);
  recognize(layout('Claude'));
  assert.deepEqual(connectedApps(), ['claude-code'], 'Claude Code also calls itself Claude');
  browser();
  recognize(layout('Claude'));
  setConnected('claude', false);
  recognize(layout('Claude'));
  assert.deepEqual(connectedApps(), []);
});

test('a browser that refuses storage or holds a damaged save still opens the setup', () => {
  for (const damaged of ['{', 'null', '5', '[]', '{"claude":"yes"}']) {
    browser({ 'layoutyard.apps': damaged });
    assert.deepEqual(connectedApps(), [], damaged);
  }
  const refuse = () => {
    throw Error('SecurityError');
  };
  globalThis.localStorage = { getItem: refuse, setItem: refuse };
  recognize(layout('Claude'));
  setConnected('codex', true);
  assert.deepEqual(connectedApps(), []);
});
