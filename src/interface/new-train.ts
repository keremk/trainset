// A new train on its way to the track. The rails where it has room are lit, and its first vehicle
// stands at the free place next to the pointer. The models in front stay at hand meanwhile, so
// another engine can take its place.
import { isEngine } from '../railway/catalog.ts';
import { modelName } from '../railway/choices.ts';
import { vehicles, type Item, type Vehicle, type Workshop } from '../railway/layout.ts';
import type { Berth, Traffic } from '../railway/traffic.ts';
import type { Stage } from '../render/stage.ts';

interface Hooks {
  say: (text: string, acts?: readonly { label: string; run: () => void }[]) => void;
  redraw: () => void;
  put: (item: Item, berth: Berth) => void;
  ended: () => void;
}

export class NewTrain {
  private db: Workshop;
  private traffic: Traffic;
  private stage: Stage;
  private hooks: Hooks;
  private item?: Item;
  private berths: Berth[] = [];
  private at?: Berth;
  // The arrow keys move it, until the pointer really goes somewhere else.
  private keys?: { x: number; y: number };
  constructor(db: Workshop, traffic: Traffic, stage: Stage, hooks: Hooks) {
    this.db = db;
    this.traffic = traffic;
    this.stage = stage;
    this.hooks = hooks;
  }
  get active() {
    return !!this.item;
  }
  // Another vehicle takes the place of the one before.
  hold(item: Item) {
    const { db, traffic, stage, hooks } = this,
      car = { ...vehicles([item.model as Vehicle['model']])[0], ...item } as Vehicle,
      known = new Map<string, boolean>();
    let why = '';
    // What the layout wouldn't accept isn't offered. The rails with the timetable have a limit of their own.
    const allowed = (on: string) => {
      if (!known.has(on))
        try {
          db.preview({ type: 'add', item, stand: { on, front: 0, facing: 1 } });
          known.set(on, true);
        } catch (error) {
          why = (error as Error).message;
          known.set(on, false);
        }
      return known.get(on)!;
    };
    this.berths = traffic.room([car], allowed);
    if (!this.berths.length) {
      this.end();
      return hooks.say(why || 'There is no free track for another train. Take a train off, or make one shorter.');
    }
    this.item = item;
    stage.hold(item);
    stage.openTrack(this.berths);
    const last = this.at;
    this.show(last && this.berths.reduce((a, b) => (away(b, last) < away(a, last) ? b : a)));
    this.guide();
  }
  // Sidings and the stalls of a roundhouse have names. They lie close together.
  private get track() {
    const { at } = this,
      name = at?.stand.on.startsWith('line:') && at.run.line.name;
    return typeof name === 'string' ? name : '';
  }
  private guide() {
    const { item, hooks, keys, track } = this;
    if (!item) return;
    const press = matchMedia('(hover: none)').matches ? 'tap' : 'click';
    hooks.say(
      `${isEngine(item.model) ? 'New train with ' : ''}${modelName(item)}${track && ' at ' + track}: ${
        keys ? 'arrow keys move it, Enter puts it down' : track ? press + ' to put it down' : press + ' the lit track where it should stand'
      }`,
      [{ label: 'Cancel', run: () => this.cancel() }],
    );
  }
  private show(at?: Berth) {
    this.at = at;
    this.stage.stand(at?.at, at?.stand.facing);
    this.hooks.redraw();
  }
  follow(x: number, y: number) {
    if (this.keys && Math.hypot(x - this.keys.x, y - this.keys.y) < 28) return;
    if (this.keys) {
      this.keys = undefined;
      this.guide();
    }
    const at = this.stage.berth(this.berths, x, y),
      { track } = this;
    if (at !== this.at) this.show(at);
    if (track !== this.track) this.guide();
  }
  // Along the track to the next free place that lies in this direction on the screen
  step(right: number, down: number, mouse = { x: 0, y: 0 }) {
    const { berths, stage } = this;
    this.keys = mouse;
    const spot = ({ at: { x, y = 0, z } }: Berth) => stage.screen({ x, y, z });
    if (!this.at) {
      // Begin in the middle of what can be seen.
      const all = berths.filter((b) => spot(b).visible);
      this.show(all[all.length >> 1] ?? berths[0]);
      return this.guide();
    }
    const from = spot(this.at);
    let best: Berth | undefined,
      least = Infinity;
    for (const berth of berths) {
      const p = spot(berth),
        along = (p.x - from.x) * right + (p.y - from.y) * down,
        beside = Math.abs((p.x - from.x) * down) + Math.abs((p.y - from.y) * right);
      if (berth === this.at || along < 4 || !p.visible) continue;
      const cost = along + beside * 2.2;
      if (cost < least) [best, least] = [berth, cost];
    }
    if (best) this.show(best);
    this.guide();
  }
  put(x?: number, y?: number) {
    if (x !== undefined && y !== undefined && !this.keys) this.follow(x, y);
    const { item, at, hooks } = this;
    if (!item || !at) return;
    this.end();
    hooks.put(item, at);
  }
  cancel() {
    if (!this.active) return;
    this.end();
    this.hooks.say('');
  }
  private end() {
    const { active } = this;
    this.item = this.at = this.keys = undefined;
    this.berths = [];
    this.stage.stand();
    this.stage.hold();
    this.stage.openTrack();
    this.hooks.redraw();
    if (active) this.hooks.ended();
  }
}
const away = (a: Berth, b: Berth) => Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z);
