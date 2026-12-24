import { DurableObject } from 'cloudflare:workers';
import {
  fileName,
  limits,
  newDraft,
  type Draft,
  type Setting,
  type TrackVersion,
} from '../src/project/draft.ts';
import type { Ask, Answer, FromApp, ToApp } from '../src/project/messages.ts';
import { isRecording, slotOf } from '../src/project/sounds.ts';
import type { Answers, Form } from './card/form.ts';
import {
  answerWait,
  day,
  earlier,
  greeting,
  keepDays,
  perDay,
  perMinute,
  pictureSize,
  returnWait,
  sockets,
  strangers,
  today,
} from './limits.ts';

type Head = Omit<Draft, 'files' | 'sounds'>;
interface Locks {
  // SHA-256 of the two keys. The design tool has one and the app has the other.
  tool: string;
  app: string;
  // The app's key follows from the tool's, so the tool can always give the owner their link.
  linked?: boolean;
}
interface Asked {
  form: Form;
  answers?: Answers;
}
interface Card {
  open: boolean;
  seen: number;
  // Whether the page is showing right now
  visible: boolean;
}
class Refusal extends Error {}
const refuse = (message: string): never => {
  throw new Refusal(message);
};
// A refusal is an answer for the design tool, so it returns as a value.
export type Reply<T> = T | { refused: string };
async function attempt<T>(work: () => T | Promise<T>): Promise<Reply<T>> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Refusal) return { refused: error.message };
    throw error;
  }
}
export const digest = async (key: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
const same = (a: string, b: string) => {
  const [p, q] = [a, b].map((v) => new TextEncoder().encode(v));
  return p.byteLength === q.byteLength && crypto.subtle.timingSafeEqual(p, q);
};

// One draft: its data, the app pages that show it, and the questions waiting for them.
export class Room extends DurableObject {
  private waiting = new Map<string, { ask: Ask; done: (answer: Answer) => void }>();
  // When the last open page went away
  private left = 0;
  // Messages from each page in this minute
  private heard = new WeakMap<WebSocket, { minute: number; count: number }>();

  private get head() {
    return this.ctx.storage.kv.get<Head>('head');
  }
  private table() {
    this.ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS files (name TEXT PRIMARY KEY, text TEXT NOT NULL, revision INTEGER NOT NULL)',
    );
    // What a change replaced. No tool call loses anything.
    this.ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS earlier (name TEXT NOT NULL, revision INTEGER NOT NULL, text TEXT NOT NULL, PRIMARY KEY (name, revision))',
    );
  }
  private files(names?: string[]) {
    if (names?.length === 0) return {};
    // Most writes change a single file. Avoid reading every recording to send one update.
    const only = names?.length === 1;
    const rows = this.ctx.storage.sql
      .exec<{ name: string; text: string; revision: number }>(
        'SELECT name, text, revision FROM files' + (only ? ' WHERE name = ?' : ''),
        ...(only ? names : []),
      )
      .toArray();
    return Object.fromEntries(
      rows
        .filter((r) => !names || names.includes(r.name))
        .map(({ name, text, revision }) => [name, { text, revision }]),
    );
  }

  async create(id: string, title: string, locks: Locks) {
    if (this.head) throw Error('This project already exists.');
    const { files: _, ...head } = newDraft(id, title);
    this.table();
    this.ctx.storage.kv.put('locks', locks);
    this.ctx.storage.kv.put('head', head);
    await this.ctx.storage.setAlarm(Date.now() + keepDays * day);
  }
  async alarm() {
    const changed = this.ctx.storage.kv.get<number>('changed') ?? 0;
    const until = changed + keepDays * day;
    if (until > Date.now()) return this.ctx.storage.setAlarm(until);
    for (const socket of this.ctx.getWebSockets()) socket.close(4004, 'This draft has expired.');
    await this.ctx.storage.deleteAll();
  }

  private prove(key: string) {
    const locks = this.ctx.storage.kv.get<Locks>('locks');
    if (!locks || !same(locks.tool, key))
      return refuse(
        'No project has this key. Copy the whole "project" value that open_project returned, or open a new one. Drafts are removed after ' +
          keepDays +
          ' days without a change.',
      );
    return this.head!;
  }
  private used() {
    const used = this.ctx.storage.kv.get<{ day: number; count: number; steps?: number }>('calls');
    return used?.day === today() ? used : { day: today(), count: 0 };
  }
  // Every tool call starts here. It proves the key and counts towards the daily limit.
  private enter(key: string, solving = false) {
    const head = this.prove(key),
      used = this.used();
    if (used.count >= perDay.calls)
      return refuse('This project has reached its limit of ' + perDay.calls + ' calls today. Go on tomorrow.');
    if (solving && (used.steps ?? 0) >= perDay.steps)
      return refuse('This project has worked out as many tracks as it may in one day. Go on tomorrow. Everything else still works.');
    this.ctx.storage.kv.put('calls', { ...used, count: used.count + 1 });
    return head;
  }
  private save(head: Head, files: string[] = []) {
    head.revision++;
    for (const name of files)
      this.ctx.storage.sql.exec('UPDATE files SET revision = ? WHERE name = ?', head.revision, name);
    this.ctx.storage.kv.put('head', head);
    this.ctx.storage.kv.put('changed', Date.now());
    this.sendDraft(head, this.names(), files);
    return head;
  }
  private sendDraft(head: Head, index: [string, number][], changed: string[], to?: WebSocket) {
    const names = index.filter(([n]) => !slotOf(n));
    const sounds = index.filter(([n]) => slotOf(n));
    this.send({ type: 'draft', draft: head, files: this.files(changed), names, sounds }, to);
  }
  private names() {
    return this.ctx.storage.sql
      .exec<{ name: string; revision: number }>('SELECT name, revision FROM files ORDER BY name')
      .toArray()
      .map(({ name, revision }) => [name, revision] as [string, number]);
  }
  private base(head: Head, base?: number) {
    if (base !== undefined && base !== head.revision)
      refuse(
        `The project is at revision ${head.revision}, not ${base}. Something else changed it. Call get_status and look at the change first.`,
      );
  }
  private state(head: Head) {
    const cards = this.cards();
    return {
      draft: head,
      files: this.names(),
      app: cards.length ? (cards.some((c) => c.visible) ? 'open' : 'in the background') : 'closed',
      linked: !!this.ctx.storage.kv.get<Locks>('locks')?.linked,
      asked: this.ctx.storage.kv.get<Asked>('asked'),
    } as const;
  }

  // With solving, the caller is about to work out a track and then calls charge or propose.
  read(key: string, solving = false) {
    return attempt(() => this.state(this.enter(key, solving)));
  }
  charge(key: string, steps: number) {
    return attempt(() => {
      this.prove(key);
      const used = this.used();
      this.ctx.storage.kv.put('calls', { ...used, steps: (used.steps ?? 0) + steps });
      return {};
    });
  }
  // Scenery or a recording as it is now, or as it was at an earlier revision
  file(key: string, name: string, revision?: number) {
    return attempt(() => {
      this.enter(key);
      this.table();
      const now = this.files([name])[name];
      const before = this.ctx.storage.sql
        .exec<{ revision: number }>('SELECT revision FROM earlier WHERE name = ? ORDER BY revision DESC', name)
        .toArray()
        .map((r) => r.revision);
      if (revision === undefined || revision === now?.revision) return { text: now?.text, earlier: before };
      if (!before.includes(revision))
        return refuse(
          `There is no ${name} from revision ${revision}. ` +
            (before.length ? 'Earlier versions: ' + before.join(', ') + '.' : 'It has no earlier versions.'),
        );
      const { text } = this.ctx.storage.sql
        .exec<{ text: string }>('SELECT text FROM earlier WHERE name = ? AND revision = ?', name, revision)
        .one();
      return { text: text as string | undefined, earlier: before };
    });
  }
  // Questions for the owner, and what they answered in the form
  question(key: string, form: Omit<Form, 'number' | 'title'>) {
    return attempt(() => {
      const head = this.enter(key);
      const number = (this.ctx.storage.kv.get<Asked>('asked')?.form.number ?? 0) + 1;
      const asked: Asked = { form: { ...form, number, title: head.title } };
      this.ctx.storage.kv.put('asked', asked);
      return asked.form;
    });
  }
  answer(key: string, number: number, answers: Answers) {
    return attempt(() => {
      const head = this.enter(key),
        asked = this.ctx.storage.kv.get<Asked>('asked');
      if (asked?.form.number !== number) return refuse('There are newer questions further down in the chat.');
      this.ctx.storage.kv.put('asked', { ...asked, answers } satisfies Asked);
      return this.state(head);
    });
  }
  propose(key: string, track: Omit<TrackVersion, 'revision'>, by: string | undefined, base?: number) {
    return attempt(() => {
      const head = this.prove(key);
      this.base(head, base);
      const revision = (head.track?.revision ?? 0) + 1;
      head.track = { ...track, revision };
      if (by) head.by = by;
      delete head.checked;
      return this.state(this.save(head));
    });
  }
  update(key: string, title: string | undefined, setting: Setting, base?: number) {
    return attempt(() => {
      const head = this.enter(key);
      this.base(head, base);
      if (title) head.title = title;
      head.setting = { ...head.setting, ...setting };
      if (JSON.stringify(head.setting).length > 60_000) refuse('These settings are too long.');
      return this.state(this.save(head));
    });
  }
  // The owner said yes to this track in the conversation.
  begin(key: string, track: number) {
    return attempt(() => {
      const head = this.enter(key);
      if (!head.track) return refuse('There is no track yet. Send one with propose_track first.');
      if (track !== head.track.revision)
        return refuse(`The newest track is version ${head.track.revision}. The owner has to agree to that one.`);
      if (head.approved === track) return this.state(head);
      head.approved = track;
      return this.state(this.save(head));
    });
  }
  write(key: string, name: string, text: string | undefined, about: string, base?: number) {
    return attempt(() => this.put(key, name, text, about, base));
  }
  private put(key: string, name: string, text: string | undefined, about: string, base?: number) {
    const head = this.prove(key);
    this.base(head, base);
    if (!head.track || head.approved !== head.track.revision)
      return refuse(
        head.track
          ? `The owner has not agreed to track version ${head.track.revision} yet. Ask them in the conversation. After their yes, call start_scenery.`
          : 'There is no track yet. Send one with propose_track, and ask the owner whether they like it.',
      );
    const sound = slotOf(name);
    if (!sound && !fileName.test(name))
      return refuse('Name the file landscape.js, models/<name>.js or shared/<name>.js, in small letters.');
    if (sound && text !== undefined && !isRecording(text))
      return refuse('Send a base64 MP3 of at most 420 kB. The sounds guide explains how to attach it.');
    const { sql } = this.ctx.storage;
    this.table();
    if (text === undefined) {
      this.setAside(name);
      sql.exec('DELETE FROM files WHERE name = ?', name);
    } else {
      if (!sound) this.checkScenerySize(name, text);
      this.setAside(name);
      sql.exec('INSERT OR REPLACE INTO files (name, text, revision) VALUES (?, ?, 0)', name, text);
    }
    head.latest = about;
    if (!sound) delete head.checked;
    else if (head.checked?.revision === head.revision) head.checked.revision++;
    return this.state(this.save(head, text === undefined ? [] : [name]));
  }
  // The four recording slots have their own bounds and never consume the scenery budget.
  private checkScenerySize(name: string, text: string) {
    const other = this.ctx.storage.sql
      .exec<{ count: number; size: number }>(
        "SELECT COUNT(*) AS count, COALESCE(SUM(LENGTH(text)), 0) AS size FROM files WHERE name <> ? AND name NOT LIKE 'sounds/%'",
        name,
      )
      .one();
    if (text.length > limits.file || other.size + text.length > limits.total || other.count >= limits.files)
      return refuse(
        text.length > limits.file
          ? `This file is too long. One file may have ${limits.file} characters, and it has ${text.length}. Move part of it to a file in shared/.`
          : other.count >= limits.files
            ? `The project has ${limits.files} files, and that is the most. Join small models into one file in shared/, or delete one.`
            : `The project's files may have ${limits.total} characters together, and with this one they would have ${other.size + text.length}.`,
      );
  }
  // Keep a file's present text before it changes. Only the oldest versions make room for new ones.
  private setAside(name: string) {
    const { sql } = this.ctx.storage;
    sql.exec(
      'INSERT OR REPLACE INTO earlier (name, revision, text) SELECT name, revision, text FROM files WHERE name = ?',
      name,
    );
    const versions = new Map<string, number>();
    const size = { scenery: 0, sounds: 0 };
    for (const old of sql
      .exec<{ name: string; revision: number; size: number }>(
        'SELECT name, revision, LENGTH(text) AS size FROM earlier ORDER BY revision DESC',
      )
      .toArray()) {
      const count = (versions.get(old.name) ?? 0) + 1;
      versions.set(old.name, count);
      const group = slotOf(old.name) ? 'sounds' : 'scenery';
      size[group] += old.size;
      if (count > earlier.versions || size[group] > earlier.total)
        sql.exec('DELETE FROM earlier WHERE name = ? AND revision = ?', old.name, old.revision);
    }
  }

  // Have an open page do something that needs the renderer.
  ask(key: string, ask: Ask) {
    return attempt(() => this.request(key, ask));
  }
  private async request(key: string, ask: Ask): Promise<Answer> {
    this.enter(key);
    // A page that is loading a new version comes back by itself.
    const open = this.cards().length > 0;
    if (!open && Date.now() - this.left > returnWait) return { error: 'closed' };
    const id = crypto.randomUUID();
    const answer = await new Promise<Answer>((resolve) => {
      const timer = setTimeout(
        () => done({ error: this.cards().length || Date.now() - this.left <= returnWait ? 'timeout' : 'closed' }),
        answerWait,
      );
      const done = (value: Answer) => {
        clearTimeout(timer);
        this.waiting.delete(id);
        resolve(value);
      };
      this.waiting.set(id, { ask, done });
      this.send({ type: 'ask', id, ask }, 'one');
    });
    if (ask.kind === 'check' && 'notes' in answer) {
      const head = this.head!;
      head.checked = { revision: head.revision, ok: answer.ok, notes: answer.notes.slice(0, 60) };
      this.ctx.storage.kv.put('head', head);
    }
    return answer;
  }

  // ---- The app
  private cards() {
    return this.ctx
      .getWebSockets()
      .map((s) => s.deserializeAttachment() as Card | null)
      .filter((c): c is Card => !!c?.open);
  }
  private send(message: ToApp, to?: 'one' | WebSocket) {
    const text = JSON.stringify(message);
    const ready = (to && to !== 'one' ? [to] : this.ctx.getWebSockets())
      .map((socket) => ({ socket, card: socket.deserializeAttachment() as Card | null }))
      .filter(({ card }) => card?.open)
      // A page that is showing draws faster than one in the background.
      .sort((a, b) => Number(b.card!.visible) - Number(a.card!.visible) || b.card!.seen - a.card!.seen);
    for (const { socket } of to === 'one' ? ready.slice(0, 1) : ready)
      try {
        socket.send(text);
      } catch {
        /* This page has just closed. */
      }
  }
  async fetch() {
    if (!this.head) return new Response('No such draft', { status: 404 });
    if (this.cards().length >= sockets) return new Response('Too many open pages', { status: 429 });
    // Whoever knows only the name of a draft must not keep its owner out. Silent connections go.
    const silent = this.ctx
      .getWebSockets()
      .map((socket) => ({ socket, card: socket.deserializeAttachment() as Card | null }))
      .filter(({ card }) => card && !card.open)
      .sort((a, b) => b.card!.seen - a.card!.seen);
    silent.forEach(({ socket, card }, i) => {
      if (i >= strangers - 1 || Date.now() - card!.seen > greeting) socket.close(4009, 'Say hello first');
    });
    const { 0: client, 1: server } = new WebSocketPair();
    // Answers a page's heartbeat without waking this room.
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ open: false, seen: Date.now(), visible: true } satisfies Card);
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(socket: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string' || data.length > pictureSize + 10_000) return socket.close(4000, 'Too long');
    const minute = Math.floor(Date.now() / 60_000),
      before = this.heard.get(socket);
    const count = before?.minute === minute ? before.count + 1 : 1;
    this.heard.set(socket, { minute, count });
    if (count > perMinute) return socket.close(4008, 'Too many messages');
    let message: FromApp;
    try {
      message = JSON.parse(data) as FromApp;
    } catch {
      return socket.close(4000, 'Not a message');
    }
    const card = socket.deserializeAttachment() as Card;
    const head = this.head;
    if (!head) return socket.close(4004, 'This draft has expired.');
    if (message.type === 'hello') {
      const locks = this.ctx.storage.kv.get<Locks>('locks')!;
      if (!same(locks.app, await digest(String(message.key)))) return socket.close(4001, 'Wrong key');
      socket.serializeAttachment({ open: true, seen: Date.now(), visible: !!message.visible } satisfies Card);
      const have = message.have ?? {};
      const names = this.names();
      const missing = names.filter(([name, revision]) => have[name] !== revision).map(([name]) => name);
      // Only this page needs its missing files, which can include several recordings.
      this.sendDraft(head, names, missing, socket);
      // A page reloads to show new scenery. It gets the open questions again.
      for (const [id, { ask }] of this.waiting) this.send({ type: 'ask', id, ask }, 'one');
      return;
    }
    if (!card.open) return socket.close(4009, 'Say hello first');
    if (message.type === 'seen')
      return socket.serializeAttachment({ ...card, seen: Date.now(), visible: !!message.visible } satisfies Card);
    if (message.type === 'answer') this.waiting.get(message.id)?.done(message.answer);
  }
  webSocketClose(socket: WebSocket, code: number, reason: string) {
    this.left = Date.now();
    if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) socket.close(code, reason);
    else socket.close();
  }
}
