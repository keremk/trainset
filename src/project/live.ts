// The line between an open page and the connector that a design tool uses.
import { readDraft, type Draft } from './draft.ts';
import { recognize } from './connected.ts';
import type { Answer, Ask, FromApp, ToApp } from './messages.ts';
import { forgetKey, keep, titled, type Kept } from './store.ts';
import { slotOf, slots, soundPath, type Recordings } from './sounds.ts';

const place = () =>
  import.meta.env.DEV ? 'ws://127.0.0.1:5188' : location.protocol.replace('http', 'ws') + '//' + location.host;
export interface Listener {
  // A new state of the draft has been saved in this browser.
  change: (draft: Draft, before?: Draft) => void;
  ask: (ask: Ask) => Promise<Answer>;
  // Whether the page is connected, and why not when the draft is gone
  state?: (state: 'on' | 'off' | 'gone') => void;
  // For models from Build: they are no layout, so nothing of them goes into the list of layouts.
  loose?: boolean;
}
export function follow(kept: Kept, { change, ask, state, loose = false }: Listener, joining = false) {
  let socket: WebSocket | undefined,
    draft = kept.draft,
    tries = 0,
    over = false,
    timer = 0,
    heard = 0;
  let saving = Promise.resolve();
  let saveError = '';
  const send = (message: FromApp) => {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(message));
    return true;
  };
  async function receive(message: ToApp) {
    if (message.type === 'ask') {
      // Finish storing what came before the question.
      await saving;
      if (saveError) return void send({ type: 'answer', id: message.id, answer: { error: saveError } });
      const answer = await ask(message.ask).catch((e: unknown) => ({ error: String((e as Error)?.message ?? e) }));
      send({ type: 'answer', id: message.id, answer });
      return;
    }
    if (message.draft.id !== kept.id || (draft && message.draft.revision < draft.revision)) return;
    // An older page may already have this revision without the recordings.
    if (draft && message.draft.revision === draft.revision && !saveError && !Object.keys(message.files).length) return;
    const files: Draft['files'] = {};
    for (const [name] of message.names) {
      const file = message.files[name] ?? draft?.files[name];
      if (file) files[name] = file;
    }
    const sounds: Recordings = {};
    for (const [name, revision] of message.sounds ?? []) {
      const slot = slotOf(name);
      if (!slot) continue;
      const file = message.files[name] ?? draft?.sounds?.[slot];
      if (file?.revision === revision) sounds[slot] = file;
    }
    const before = draft;
    const next = titled(readDraft({ ...message.draft, files, ...(message.sounds?.length ? { sounds } : {}) }), kept.named);
    draft = next;
    saving = saving.then(async () => {
      if (over || loose) return;
      await keep({ id: kept.id, draft: next, ...(joining ? { key: kept.key } : {}) }, { create: joining });
      recognize({ id: kept.id, draft: next });
      joining = false;
      saveError = '';
      document.getElementById('save-warning')?.remove();
    }).catch(() => {
      saveError = 'This browser could not save the latest layout. Free some space, then reopen the project link.';
      const warning = document.getElementById('save-warning') ?? document.createElement('p');
      warning.id = 'save-warning';
      warning.setAttribute('role', 'alert');
      warning.textContent = saveError;
      document.body.append(warning);
    });
    await saving;
    if (!over && !saveError && draft === next) change(next, before);
  }
  // A line can die without a word: a laptop that slept, a changed network. Ask every 20
  // seconds, and start again when nothing comes back.
  const pulse = window.setInterval(() => {
    if (!socket || over) return;
    if (Date.now() - heard > 45_000) {
      if (socket.readyState <= WebSocket.OPEN) drop();
    } else if (socket.readyState === WebSocket.OPEN) socket.send('ping');
  }, 20_000);
  function drop() {
    const old = socket!;
    old.onopen = old.onmessage = old.onclose = null;
    old.close();
    state?.('off');
    connect();
  }
  function connect() {
    if (over || !kept.key) return;
    heard = Date.now();
    socket = new WebSocket(place() + '/connect/' + kept.id);
    socket.onopen = () => {
      tries = 0;
      heard = Date.now();
      const have = Object.fromEntries(Object.entries(draft?.files ?? {}).map(([n, f]) => [n, f.revision]));
      for (const slot of slots) {
        const clip = draft?.sounds?.[slot];
        if (clip) have[soundPath(slot)] = clip.revision;
      }
      send({ type: 'hello', key: kept.key!, visible: !document.hidden, have });
      state?.('on');
    };
    socket.onmessage = (event) => {
      heard = Date.now();
      if (event.data === 'pong') return;
      receive(JSON.parse(event.data as string) as ToApp).catch((e) => console.error(e));
    };
    socket.onclose = ({ code }) => {
      if (over) return;
      // The key is wrong or the draft has expired. The copy in this browser stays.
      if (code === 4001 || code === 4004) {
        close();
        if (!joining && !loose) void forgetKey(kept.id, kept.key!).catch(console.warn);
        return state?.('gone');
      }
      state?.('off');
      timer = window.setTimeout(connect, Math.min(30_000, 1000 * 2 ** tries++));
    };
  }
  const seen = () => {
    // Timers stand still while a computer sleeps.
    if (!document.hidden && !over && socket && Date.now() - heard > 60_000) return drop();
    if (!send({ type: 'seen', visible: !document.hidden }) && !document.hidden && !over) {
      clearTimeout(timer);
      if (socket?.readyState !== WebSocket.CONNECTING) connect();
    }
  };
  document.addEventListener('visibilitychange', seen);
  connect();
  function close() {
    over = true;
    clearTimeout(timer);
    clearInterval(pulse);
    document.removeEventListener('visibilitychange', seen);
    socket?.close();
  }
  return { close, send };
}
export type Live = ReturnType<typeof follow>;
