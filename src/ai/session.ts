// One conversation with an AI app about models from Build. It keeps two versions of each model: how it
// was when the owner last decided, and how the AI app and the owner have changed it since. The table and
// the bench only show them. Nothing here touches the layout.
import type { ModelInfo, Outcome } from '../box/wire.ts';
import { attach } from '../catalog/bodies.ts';
import { needed, tryOut } from '../catalog/shop.ts';
import { chosen, type Handover, type Scope, type Settled } from '../project/bench.ts';
import type { App } from '../project/connected.ts';
import type { Draft } from '../project/draft.ts';
import { follow, type Live } from '../project/live.ts';
import type { Answer, Look } from '../project/messages.ts';
import type { Shop } from '../project/store.ts';
import { catalog, isVehicle, type ModelId } from '../railway/catalog.ts';
import { sameFinish } from '../railway/finish.ts';
import { original, type Copy, type Item } from '../railway/layout.ts';
import { ageAll } from '../railway/stories.ts';
import { grant, sameCoat, thingOf } from '../railway/wishes.ts';
import { appOf } from './apps.ts';

export interface Piece {
  id: string;
  item: Item;
  name: string;
  at?: [number, number];
  train?: string;
}
export interface Subject {
  scope: Scope;
  pieces: Piece[];
  // In a sentence: "this boxcar", "the express", "everything on the table"
  label: string;
  // The copy on the table that is on the bench
  target?: string;
}
// Survives a reload of this tab. The request has a code that works once, so it goes when it's used.
interface Saved {
  id: string;
  key: string;
  app: App;
  layout: string;
  scope: Scope;
  label: string;
  target?: string;
  request?: string;
  opened: boolean;
  covered: number;
  settled: number;
  as?: Settled;
  // New models that are on the table already, by the revision of their file
  taken?: Record<string, number>;
  before: Piece[];
}
const savedAs = 'layoutyard.ask';
export function savedFor(layout: string): Saved | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem(savedAs) ?? 'null') as Saved | null;
    // Models can go away between two visits, for example a layout that was deleted.
    if (saved?.layout !== layout || !saved.before.every((p) => Object.hasOwn(catalog, p.item.model))) return;
    return saved;
  } catch {
    return;
  }
}

// A model that didn't exist before
export interface Made {
  model: ModelId;
  name: string;
  info: ModelInfo;
  shop: Shop;
}
interface Listener {
  // These models look different now. The parts say where, unless it's the whole model.
  changed: (news: Map<string, readonly string[] | undefined>) => void;
  // Something else to tell the owner
  update: () => void;
  picture: (wish: Look, item?: Item) => Answer | Promise<Answer>;
  // What the shaders have to say about a new shape
  faults: (item: Item) => Promise<string[]>;
}
// Build once the AI app has stopped writing for this long.
const quiet = 2500;

export class Session {
  readonly saved: Saved;
  readonly app;
  state: 'on' | 'off' | 'gone' = 'off';
  draft?: Draft;
  // What stops the newest shape
  mistake?: string;
  building = false;
  // New models that wait to be placed. A new shape of the model on the bench is among the changes instead.
  made: Made[] = [];
  // As decided last, and as changed since
  readonly before = new Map<string, Piece>();
  readonly now = new Map<string, Piece>();
  private live: Live;
  private hear: Listener;
  private applied: number;
  private built: number;
  private shape?: string;
  private report?: { ok: boolean; notes: string[] };
  private timer = 0;
  private work = Promise.resolve();
  private telling = 0;

  constructor(saved: Saved, listener: Listener) {
    this.saved = saved;
    this.app = appOf(saved.app);
    this.hear = listener;
    this.applied = this.built = Math.max(1, saved.settled);
    for (const piece of saved.before) {
      this.before.set(piece.id, piece);
      this.now.set(piece.id, piece);
    }
    this.live = follow(
      { id: saved.id, key: saved.key, saved: 0 },
      {
        loose: true,
        change: (draft) => this.receive(draft),
        ask: (ask) => (ask.kind === 'check' ? this.check() : this.look(ask)),
        state: (state) => {
          this.state = state;
          // After a break the AI app should know what the owner did meanwhile.
          if (state === 'on') this.tell();
          this.hear.update();
        },
      },
    );
    this.keep();
  }
  static start(opened: { id: string; key: string }, subject: Subject, app: App, layout: string, request: string, beside: { opened: boolean; covered: number }, listener: Listener) {
    const { scope, label, target, pieces } = subject;
    const { id, key } = opened;
    return new Session({ id, key, app, layout, scope, label, target, request, ...beside, settled: 0, before: pieces }, listener);
  }
  private keep() {
    this.saved.before = [...this.before.values()];
    try {
      sessionStorage.setItem(savedAs, JSON.stringify(this.saved));
    } catch {
      // It still works until the page closes.
    }
  }
  get scope() {
    return this.saved.scope;
  }
  // Who is at work there
  get who() {
    return this.draft?.by ?? this.app.by;
  }
  get joined() {
    return !!this.draft?.bench?.joined;
  }
  get latest() {
    return this.draft && this.draft.revision > Math.max(1, this.saved.settled) ? this.draft.latest : undefined;
  }
  // Which models are not as they were
  get changes() {
    return [...this.now.values()].filter(({ id, item }) => {
      const old = this.before.get(id);
      return old && (old.item.model !== item.model || !sameFinish(old.item, item));
    });
  }
  // The change has a name of its own in the catalog, and the model that it began with can stay as it was.
  get aside() {
    return this.saved.as === 'saved as a new model' && (this.draft?.revision ?? 0) <= this.saved.settled;
  }
  // The owner turns to something else. From here on it's the model on the table again.
  back() {
    for (const [id, piece] of this.before) this.now.set(id, piece);
    this.tell();
  }
  // A starter becomes the owner's copy with the first change, under a name of its own.
  belongs(layout: string) {
    if (this.saved.layout === layout) return;
    this.saved.layout = layout;
    this.keep();
  }
  opened(covered: number) {
    Object.assign(this.saved, { opened: true, covered });
    this.keep();
  }

  // ---- From the AI app

  private receive(draft: Draft) {
    this.draft = draft;
    if (this.joined && this.saved.request) {
      delete this.saved.request;
      this.keep();
    }
    const news = this.stroke(draft);
    if (Object.values(draft.files).some((f) => f.revision > this.built)) {
      this.building = true;
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => void this.build(), quiet);
    }
    if (news.size) this.hear.changed(news);
    this.hear.update();
  }
  private stroke({ bench, revision }: Draft) {
    const news = new Map<string, readonly string[] | undefined>();
    for (const wish of bench?.strokes ?? []) {
      if (wish.revision <= this.applied) continue;
      const all = chosen([...this.now.values()], wish.ids),
        // Many at once are not all equally old, and each has its own stains.
        spread = all.length > 1 && (wish.story !== undefined || wish.age !== undefined) && wish.story !== 'Clean',
        whole = wish.story !== undefined || wish.age !== undefined || !!wish.layers || !!wish.stains;
      for (const piece of all) {
        let item = grant(piece.item, wish);
        if (spread) {
          const { [piece.id]: wear } = ageAll([{ ...item, id: piece.id } as Copy], item);
          if (wear) item = { ...item, wear };
        }
        if (item === piece.item) continue;
        this.now.set(piece.id, { ...piece, item });
        const known = news.get(piece.id),
          parts = whole || (news.has(piece.id) && !known) ? undefined : [...(known ?? []), ...(wish.paints ?? []).map((p) => p.part)];
        news.set(piece.id, parts);
      }
    }
    this.applied = Math.max(this.applied, revision);
    return news;
  }

  // The files of a model become a model of this page. One after the other, and always the newest.
  private build() {
    clearTimeout(this.timer);
    this.work = this.work.then(() => this.assemble()).catch((e: unknown) => {
      this.mistake = (e as Error).message;
      this.building = false;
      this.hear.update();
    });
    return this.work;
  }
  private async assemble(): Promise<void> {
    const { draft } = this;
    if (!draft) return;
    const news = Object.entries(draft.files)
      .filter(([, f]) => f.revision > this.built)
      .sort(([, a], [, b]) => a.revision - b.revision)
      .map(([name]) => name);
    if (!news.length) return;
    const texts = Object.fromEntries(Object.entries(draft.files).map(([name, { text }]) => [name, text])),
      { taken = {}, settled } = this.saved,
      models = news.filter((name) => name.startsWith('models/') && draft.files[name].revision > (taken[name] ?? 0)),
      single = this.scope === 'model';
    // A helper has changed, so what uses it looks different, too.
    if (single) this.shape = models.at(-1) ?? this.shape ?? draft.bench?.file;
    const wanted = single
      ? this.shape && texts[this.shape] !== undefined
        ? [this.shape]
        : []
      : Object.keys(texts).filter((name) => name.startsWith('models/') && draft.files[name].revision > Math.max(1, settled, taken[name] ?? 0));
    this.built = draft.revision;
    if (!wanted.length) {
      this.building = false;
      if (!single) this.made = [];
      return this.hear.update();
    }
    const files = Object.assign({}, ...wanted.map((name) => needed(texts, name))) as Record<string, string>,
      [{ build }, { unpack, Budget }, { live }, { projects }, { weigh }] = await Promise.all([
        import('../made/box.ts'),
        import('../made/unpack.ts'),
        import('../catalog/bodies.ts'),
        import('../railway/projects.ts'),
        import('../box/wire.ts'),
      ]),
      outcome: Outcome = await build({ plan: projects.kyoto.track as never, places: [], files });
    // The AI app has already written the next one.
    if (this.draft !== draft && Object.values(this.draft!.files).some((f) => f.revision > this.built)) return this.assemble();
    this.building = false;
    if ('error' in outcome) {
      const { file, line, error, notes } = outcome;
      this.mistake = (file ? file + (line ? ':' + line : '') + ': ' : '') + error;
      this.report = { ok: false, notes: [this.mistake, ...notes] };
      return this.hear.update();
    }
    this.mistake = undefined;
    const { models: bodies, report } = outcome.pack,
      set = `shop-${this.saved.id.slice(6)}-${draft.revision}`,
      facts = Object.fromEntries(wanted.map((name) => [name.slice(7, -3), bodies[name.slice(7, -3)].info])),
      shop = { title: Object.values(facts)[0].name, by: this.who, files };
    tryOut(set, shop, facts);
    const built = Object.entries(facts).map(([name, info]) => {
      const model = `${set}/${name}` as ModelId;
      attach(model, unpack(bodies[name].body, live, new Budget()));
      const made = { model, name: info.name, info, shop };
      this.shapes.set(model, made);
      return made;
    });
    const faults = (await Promise.all(built.map((m) => this.hear.faults(original(m.model))))).flat();
    this.report = {
      ok: !report.problems.length && !faults.length,
      notes: [
        ...faults,
        ...report.problems,
        ...Object.entries(bodies).map(([name, { body }]) => {
          const { calls, triangles } = weigh({ geometries: [], textures: [], materials: [], meshes: [], rigs: [], drifts: [] }, [{ name, body, copies: 1 }]);
          return `Built ${name}: ${calls} draw calls, ${(triangles / 1000).toFixed(1)} thousand triangles.`;
        }),
        ...report.notes,
      ],
    };
    const shown = new Map<string, undefined>(),
      piece = this.now.get('model'),
      [{ model, name }] = built;
    if (!piece) this.made = built;
    // A kiosk can't take the place of a wagon.
    else if (roleOf(model) !== roleOf(piece.item.model)) this.made = [...this.made.filter((m) => m.model.split('/')[1] !== model.split('/')[1]), ...built];
    else {
      this.now.set('model', { ...piece, name, item: sameCoat(piece.item, original(model)) });
      shown.set('model', undefined);
    }
    this.hear.changed(shown);
    this.hear.update();
    this.tell();
  }

  // Every shape of this conversation. Undo on the bench can go back to an earlier one.
  private shapes = new Map<string, Made>();
  madeAs(model: ModelId) {
    return this.shapes.get(model);
  }
  // A new model has gone to the table.
  took({ model }: Made) {
    this.made = this.made.filter((m) => m.model !== model);
    const file = 'models/' + model.split('/')[1] + '.js';
    this.saved.taken = { ...this.saved.taken, [file]: this.draft?.files[file]?.revision ?? 0 };
    this.keep();
  }

  // ---- Its questions

  private async check(): Promise<Answer> {
    if (this.building) await this.build();
    if (!this.report) return { ok: true, notes: ['No model file has changed yet. Paint and weathering need no check.'] };
    return this.report;
  }
  private async look(wish: Look): Promise<Answer> {
    if (this.building) await this.build();
    const { model, view, from } = wish;
    if (this.mistake && !model) return { error: 'The model could not be built. ' + this.mistake };
    if (model !== undefined) {
      const known = this.now.get(model)?.item ?? this.itemOf([...this.shapes.values()].findLast((m) => m.model.endsWith('/' + model))?.model);
      if (known) return this.picture(wish, known);
      const names = [...this.now.keys(), ...this.made.map((m) => m.model.split('/')[1])];
      return { error: `There is no “${model.slice(0, 40)}” here. There are ${names.slice(0, 24).join(', ')}${names.length > 24 ? ' and more' : ''}.` };
    }
    if (this.scope === 'model' && (!view || from)) return this.picture(wish, this.now.get('model')!.item);
    return this.picture(wish);
  }
  private itemOf(model?: ModelId) {
    if (!model) return;
    const now = this.now.get('model')?.item;
    return now?.model === model ? now : original(model);
  }
  private picture(wish: Look, item?: Item) {
    const { model: _, ...rest } = wish;
    return this.hear.picture(item ? rest : wish, item);
  }

  // ---- From the owner

  // They changed something themselves, here or on the table. That is where the AI app goes on.
  set(id: string, item: Item) {
    const piece = this.now.get(id);
    if (!piece || piece.item === item) return;
    this.now.set(id, { ...piece, item });
    this.tell();
  }
  // The table has other models now, or these have changed there. What the owner did counts.
  follow(pieces: readonly Piece[]) {
    const ids = new Set(pieces.map((p) => p.id));
    for (const id of this.before.keys()) if (!ids.has(id)) (this.before.delete(id), this.now.delete(id));
    for (const piece of pieces) {
      const old = this.before.get(piece.id),
        same = old && old.item.model === piece.item.model && sameFinish(old.item, piece.item);
      if (same) {
        this.before.set(piece.id, piece);
        this.now.set(piece.id, { ...piece, item: this.now.get(piece.id)!.item });
      } else {
        this.before.set(piece.id, piece);
        this.now.set(piece.id, piece);
      }
    }
    this.keep();
    this.tell();
  }
  settle(as: Settled) {
    const from = as === 'discarded' ? this.before : this.now;
    // What is saved as a new model leaves the one it began with open.
    if (as !== 'saved as a new model') for (const [id, piece] of from) (as === 'discarded' ? this.now : this.before).set(id, piece);
    if (this.draft) this.saved.settled = this.draft.revision;
    this.saved.as = as;
    if (as === 'discarded') this.made = [];
    this.mistake = undefined;
    this.keep();
    this.tell();
    this.hear.update();
  }
  private tell() {
    clearTimeout(this.telling);
    this.telling = window.setTimeout(() => {
      this.live?.send({
        type: 'bench',
        things: [...this.now.values()].map(({ id, item, name, at, train }) => thingOf(item, id, name, at, train)),
        ...(this.saved.as ? { settled: { revision: this.saved.settled, as: this.saved.as } } : {}),
      });
    }, 500);
  }
  close() {
    this.live.close();
    clearTimeout(this.timer);
    clearTimeout(this.telling);
    try {
      sessionStorage.removeItem(savedAs);
    } catch {
      /* private mode */
    }
  }
}

const roleOf = (model: ModelId) => (isVehicle(model) ? 'train' : catalog[model].kind);

// ---- A new conversation
export async function handOver(bench: Handover, files: Record<string, string>) {
  const response = await fetch('/connect/bench', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bench, files }),
  });
  if (!response.ok) throw Error('The connector answered ' + response.status);
  const { id, key, handoff } = (await response.json()) as { id?: unknown; key?: unknown; handoff?: unknown };
  if (typeof id !== 'string' || typeof key !== 'string' || typeof handoff !== 'string') throw Error('The connector sent something else.');
  return { id, key, handoff };
}
