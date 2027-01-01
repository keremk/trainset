// Several trains on one track, each with its own driver. They obey the signals and stop at
// buffers by themselves. Everything else is up to the player, including a collision.
import { consist, offsets, type Frame } from '../railway/line.ts';
import type { Car } from '../railway/catalog.ts';
import { mm } from '../track/drive.ts';
import { unit, type RailPoint, type Route, type Run } from '../track/network.ts';
import type { Bridge, Wish } from './bridge.ts';
import { fouling, overhang, reversedRoute, turnedPoint, type Aspect, type Points, type Signal, type Way, type Yard } from './yard.ts';

// "pit": the bridge of the turntable doesn't lead to its track. "bridge": it stands on the middle of one.
export type State = 'running' | 'stopped' | 'signal' | 'waiting' | 'buffers' | 'pit' | 'bridge' | 'wreck';
export type PlayEvent =
  | { type: 'points'; points: Points; by: Runner }
  | { type: 'overrun'; signal: Signal; by: Runner }
  | { type: 'bump' | 'crash'; a: Contact; b: Contact; closing: number };
export interface Contact {
  runner: Runner;
  car: number;
  // Metres a second in the direction that the engine points to
  speed: number;
}
interface Span {
  run: Run;
  a: number;
  b: number;
}
// A part of the track that belongs to one train for now
interface Claim {
  spans: Span[];
  joints: Set<string>;
}
const kmh = mm / 3.6;
// A train stops this far from a red signal, in table millimetres.
const sight = 70;
// On Automatic a train stays this far behind another one, and goes no faster than this when it closes up.
const distanceKept = 120;
const onSight = 25;
// Below this closing speed in km/h buffers meet buffers and nothing breaks.
export const gentle = 9;
export const halfWidth = 1.36;

const clash = (a: Claim, b: Claim) =>
  a.spans.some((p) => b.spans.some((q) => p.run === q.run && p.a < q.b - 1 && q.a < p.b - 1)) ||
  [...a.joints].some((joint) => b.joints.has(joint));

// How far a train may reach beyond the end of its track: on a bridge its buffers do.
const over = (run: Run) => (run.table ? overhang : 0);
export class Runner {
  readonly id: number;
  stock: readonly Car[] = [];
  offsets: number[] = [];
  // Buffer to buffer, and half the engine in scene metres
  size = 0;
  half = 0;
  // Lines under the train and where each begins, in the train's own distance
  chain: { run: Run; at: number }[] = [];
  low = 0;
  // Whether the engine is at the far end of the line (1) or at its start (-1)
  facing: Way = 1;
  running = false;
  gear: Way = 1;
  // What the driver wants, in km/h, and what the train does, in millimetres a second
  target = 40;
  speed = 0;
  moving: Way = 1;
  state: State = 'stopped';
  frames: Frame[] = [];
  // Signals it may pass although they show red to others, and one it could not stop for
  cleared = new Set<string>();
  overrun = '';
  granted = false;
  // On Automatic. A timetable moves this train and the signals only see it.
  passes = false;
  // Trains with the same name share rails.
  party = '';
  // All blocks are taken, so it closes up to the train ahead without a clear signal.
  sight = false;
  // The only train that can move here. It turns back at whatever is in its way.
  shuttle = false;
  // It works at a roundhouse and knows its way without signals.
  works = false;
  // How far it may go, counted from the start of a line
  until?: { run: Run; s: number };
  // The bridge that it has stopped on. Now it can leave on either side.
  berth?: Bridge;
  private patience = 0;
  waits(dt: number, most: number) {
    this.patience += dt;
    if (this.patience < most) return false;
    this.patience = 0;
    return true;
  }
  goes() {
    this.patience = 0;
  }
  home?: { route: Route; low: number; facing: Way };
  private box: Dispatcher;

  constructor(box: Dispatcher, id: number) {
    this.box = box;
    this.id = id;
  }
  get high() {
    return this.low + this.size;
  }
  get kmh() {
    return this.speed / kmh;
  }
  // How far the engine's centre has come along the train's own path, in scene metres
  get distance() {
    return (this.facing > 0 ? this.high : -this.low) * unit - this.half;
  }
  setStock(stock: readonly Car[]) {
    this.stock = stock;
    this.offsets = offsets(stock);
    this.half = stock[0].length / 2;
    this.size = (this.offsets.at(-1)! + stock.at(-1)!.length / 2 + this.half) * mm;
  }
  // Stand on a route, with the rear or front end nearest to its start at this distance.
  place(route: Route, low: number, facing: Way) {
    const { path, closed, length } = route;
    if (closed) low = ((low % length) + length) % length;
    let at = 0,
      i = 0;
    while (low > at + path[i].length && i < path.length - 1) at += path[i++].length;
    this.chain = [{ run: path[i], at }];
    while (at + path[i].length < low + this.size) {
      at += path[i].length;
      i++;
      if (i === path.length) {
        if (!closed) break;
        i = 0;
      }
      this.chain.push({ run: path[i], at });
    }
    this.low = low;
    this.facing = facing;
  }
  settle(route: Route, low: number, facing: Way) {
    this.place(route, low, facing);
    this.home = { route, low, facing };
  }
  // Stand and move exactly as another signal box had this train.
  take({ chain, low, facing, gear, moving, speed, berth }: Runner) {
    Object.assign(this, { chain: [...chain], low, facing, gear, moving, speed, berth });
    this.state = speed ? 'running' : 'stopped';
    this.granted = this.sight = false;
    this.overrun = '';
    this.until = undefined;
    this.cleared.clear();
    this.goes();
    this.look();
  }
  // The end that leads when the train goes this way
  lead(way: Way) {
    const { run, at } = way > 0 ? this.chain.at(-1)! : this.chain[0];
    return { run, s: (way > 0 ? this.high : this.low) - at };
  }
  at(u: number): RailPoint {
    const { yard } = this.box;
    let { run, at } = this.chain[0];
    if (u < at) {
      for (let way: Run | undefined = run; u < at && way; ) {
        way = yard.next(run, -1);
        if (way) at -= (run = way).length;
      }
      return yard.track.sample(run, u - at);
    }
    for (const part of this.chain) {
      ({ run, at } = part);
      if (u <= at + run.length) return yard.track.sample(run, u - at);
    }
    for (let way: Run | undefined = run; u > at + run.length && way; ) {
      way = yard.next(run, 1);
      if (way) {
        at += run.length;
        run = way;
      }
    }
    return yard.track.sample(run, u - at);
  }
  // Scene metres along the train's own path, as cars and cameras expect it
  path = (s: number): Frame =>
    this.box.scene(this.facing > 0 ? this.at(s * mm) : turnedPoint(this.at(-s * mm)));
  look() {
    this.frames = consist(this.distance, this.stock, this.offsets, this.path);
  }
  // Stand on this bridge alone, so that it can turn.
  board({ deck }: Bridge) {
    this.chain = this.chain.filter(({ run }) => run === deck);
    this.speed = 0;
  }
  // The bridge is counted from its other end now. The train stays where it is and goes on as before.
  flip() {
    const [{ run, at }] = this.chain;
    this.low = -this.high;
    this.chain = [{ run, at: -(at + run.length) }];
    this.facing = -this.facing as Way;
    this.moving = -this.moving as Way;
  }
  // Which lines the train is on, for signals and points
  spans(): Span[] {
    return this.chain.map(({ run, at }) => ({
      run,
      a: Math.max(0, this.low - at),
      b: Math.min(run.length, this.high - at),
    }));
  }
  move(way: Way, distance: number) {
    const { yard } = this.box;
    this.low += way * distance;
    if (way > 0) {
      for (let last = this.chain.at(-1)!; this.high > last.at + last.run.length; last = this.chain.at(-1)!) {
        const pushed = yard.trail(last.run, 1);
        if (pushed) this.box.events.push({ type: 'points', points: pushed, by: this });
        const run = yard.next(last.run, 1);
        if (!run) {
          this.low = Math.min(this.low, last.at + last.run.length + over(last.run) - this.size);
          break;
        }
        this.chain.push({ run, at: last.at + last.run.length });
      }
      while (this.chain.length > 1 && this.chain[1].at <= this.low) this.chain.shift();
    } else {
      for (let first = this.chain[0]; this.low < first.at; first = this.chain[0]) {
        const pushed = yard.trail(first.run, -1);
        if (pushed) this.box.events.push({ type: 'points', points: pushed, by: this });
        const run = yard.next(first.run, -1);
        if (!run) {
          this.low = Math.max(this.low, first.at - over(first.run));
          break;
        }
        this.chain.unshift({ run, at: first.at - run.length });
      }
      while (this.chain.length > 1 && this.chain.at(-1)!.at >= this.high) this.chain.pop();
    }
  }
}

export interface Obstacle {
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  length: number;
}
// Two boxes on the ground overlap if no edge of either separates them.
export function overlap(a: Obstacle, b: Obstacle) {
  if (Math.abs(a.y - b.y) > 3) return false;
  const x = b.x - a.x,
    z = b.z - a.z,
    la = a.length / 2,
    lb = b.length / 2;
  if (Math.hypot(x, z) > la + lb + 2 * halfWidth) return false;
  const cos = Math.abs(a.dx * b.dx + a.dz * b.dz),
    sin = Math.abs(a.dx * b.dz - a.dz * b.dx);
  return (
    Math.abs(x * a.dx + z * a.dz) < la + lb * cos + halfWidth * sin &&
    Math.abs(z * a.dx - x * a.dz) < halfWidth * (1 + cos) + lb * sin &&
    Math.abs(x * b.dx + z * b.dz) < lb + la * cos + halfWidth * sin &&
    Math.abs(z * b.dx - x * b.dz) < halfWidth * (1 + cos) + la * sin
  );
}
const boxOf = (runner: Runner, i: number): Obstacle => {
  const { x, z, dx, dz, y = 0 } = runner.frames[i];
  return { x, y, z, dx, dz, length: runner.stock[i].length };
};

export class Dispatcher {
  readonly yard: Yard;
  readonly scene: (p: RailPoint) => Frame;
  runners: Runner[] = [];
  // Signals that keep trains apart by themselves
  auto = false;
  events: PlayEvent[] = [];
  // Bridges that stand still again, for the sound
  arrived: Bridge[] = [];
  // On Automatic trains keep their distance, whatever the signals say. Nothing can crash.
  safe = false;
  // On Automatic, the lines that trains go around on. One that waits beside them stays clear of the points.
  loops?: (run: Run) => boolean;
  private claims = new Map<Runner, Claim>();

  constructor(yard: Yard, scene: (p: RailPoint) => Frame) {
    this.yard = yard;
    this.scene = scene;
  }
  add(stock: readonly Car[]) {
    const runner = new Runner(this, this.runners.length);
    runner.setStock(stock);
    this.runners.push(runner);
    return runner;
  }

  // The next thing on the way that a driver has to know about
  private nextSignal(run: Run, s: number, way: Way, reach = Infinity) {
    const seen = new Set<Run>();
    for (const part of this.yard.ahead(run, s, way, reach)) {
      let best: Signal | undefined;
      for (const signal of this.yard.signals)
        if (
          signal.run === part.run &&
          (signal.s - part.from) * way > (part.away ? -1 : 0.5) &&
          (!best || (signal.s - best.s) * way < 0)
        )
          best = signal;
      if (best) return { signal: best, away: part.away + Math.abs(best.s - part.from) };
      if (seen.has(part.run)) return;
      seen.add(part.run);
    }
    return;
  }
  private buffers(run: Run, s: number, way: Way, reach: number) {
    let last: { away: number; run: Run } | undefined;
    for (const { away, from, to, run: now } of this.yard.ahead(run, s, way, reach))
      last = { away: away + Math.abs(to - from), run: now };
    return last && !this.yard.next(last.run, way) ? { stop: last.away - this.yard.margin(last.run, way), pit: !!last.run.table || !!this.yard.spoke(last.run, way) } : undefined;
  }

  // ---- Turntables

  // Whether a train stands on a bridge with all its wheels
  aboard({ chain, low, high }: Runner, { deck }: Bridge) {
    const part = chain.find(({ run }) => run === deck);
    return !!part && low >= part.at - overhang && high <= part.at + deck.length + overhang;
  }
  carries = (runner: Runner, { deck }: Bridge) => runner.size <= deck.length + 2 * overhang;
  // Who keeps a bridge from turning: a train that is only partly on it, or one that is about to be
  holds(bridge: Bridge): { by: Runner; why: 'across' | 'moves' } | undefined {
    for (const by of this.runners) {
      if (by.chain.some(({ run }) => run === bridge.deck)) {
        if (by.speed) return { by, why: 'moves' };
        if (by.state === 'wreck' || !this.aboard(by, bridge)) return { by, why: 'across' };
      } else if (by.speed) {
        const { run, s } = by.lead(by.moving);
        for (const part of this.yard.ahead(run, s, by.moving, by.speed ** 2 / (10 * mm) + 60)) if (part.run === bridge.deck) return { by, why: 'moves' };
      }
    }
    return;
  }
  // Turn a bridge with whoever stands on it.
  swing(bridge: Bridge, turn: (bridge: Bridge) => boolean) {
    if (bridge.moving || this.holds(bridge) || !turn(bridge)) return false;
    for (const runner of this.runners) if (this.aboard(runner, bridge)) runner.board(bridge);
    this.yard.version++;
    return true;
  }
  // Line a bridge up with one of its tracks. A train on it leaves over the end that it would go to now.
  send(bridge: Bridge, position: number) {
    const on = this.runners.find((runner) => this.aboard(runner, bridge));
    return this.swing(bridge, () => bridge.go(position, on && ((on.facing * on.gear) as Way)));
  }
  wish = (bridge: Bridge, wish: Wish) =>
    typeof wish === 'number'
      ? this.send(bridge, wish)
      : this.swing(bridge, () => (wish === 'half' ? bridge.half() : bridge.next(wish === 'next' ? 1 : -1)));
  // Returns the bridges that have just arrived.
  turns(dt: number) {
    return this.yard.bridges.filter((bridge) => {
      if (!bridge.update(dt)) return false;
      this.yard.version++;
      for (const runner of this.runners) if (runner.chain[0]?.run === bridge.deck) runner.look();
      return !bridge.moving;
    });
  }
  // Every line has one sense, and a bridge can carry it on for only one of two stalls that lie
  // across from each other. Let it be the one that this train comes from or goes to.
  private align(runner: Runner) {
    const { yard } = this;
    if (!yard.bridges.length) return;
    const way = (runner.speed ? runner.moving : runner.facing * runner.gear) as Way,
      { run, s } = runner.lead(way);
    let last = run;
    for (const part of yard.ahead(run, s, way, 1500)) last = part.run;
    if (yard.next(last, way)) return;
    const on = yard.bridge(last),
      spoke = on ? undefined : yard.spoke(last, way),
      bridge = on ?? spoke?.bridge;
    if (!bridge || bridge.moving) return;
    if (on ? runner.berth !== on || !on.track(way) : !bridge.faces(spoke!.track.position)) return;
    if (this.runners.some((o) => o !== runner && o.chain.some((part) => part.run === bridge.deck))) return;
    if (on) {
      if (runner.speed) return;
      runner.board(bridge);
      runner.flip();
    }
    bridge.flip();
    yard.version++;
  }
  // How far it is to the middle of the next bridge that is long enough for the train
  private middle(runner: Runner, run: Run, s: number, way: Way, reach: number) {
    for (const bridge of this.yard.bridges) {
      const part = runner.chain.find((p) => p.run === bridge.deck);
      if (!part || runner.berth === bridge || !this.carries(runner, bridge)) continue;
      const away = way * (part.at + (bridge.deck.length - runner.low - runner.high) / 2);
      if (away > -1) return Math.max(0, away);
    }
    for (const part of this.yard.ahead(run, s, way, reach)) {
      const bridge = this.yard.bridge(part.run);
      if (!bridge || runner.berth === bridge || !this.carries(runner, bridge) || runner.chain.some((p) => p.run === part.run)) continue;
      const away = part.away + way * ((bridge.deck.length + way * runner.size) / 2 - part.from);
      if (away > -1) return Math.max(0, away);
    }
    return Infinity;
  }
  private occupied(runner: Runner): Claim {
    const spans = runner.spans(),
      joints = new Set<string>();
    for (const { run, a, b } of spans) {
      if (this.yard.fork(run.line.from, 1) && a < fouling) joints.add(run.line.from);
      if (this.yard.fork(run.line.to, -1) && run.length - b < fouling) joints.add(run.line.to);
    }
    return { spans, joints };
  }
  // Everything between a place and the next signal
  private block(run: Run, s: number, way: Way): Claim {
    const end = this.nextSignal(run, s, way),
      spans: Span[] = [],
      joints = new Set<string>(),
      reach = end?.away ?? 40_000;
    for (const { run: now, from, to, away } of this.yard.ahead(run, s, way, reach)) {
      if (!end && spans.some((span) => span.run === now)) break;
      const stop = Math.abs(to - from) + away > reach ? from + way * (reach - away) : to;
      spans.push({ run: now, a: Math.min(from, stop), b: Math.max(from, stop) });
      const joint = this.yard.joint(now, way);
      if (stop === to && (this.yard.fork(joint, 1) || this.yard.fork(joint, -1))) joints.add(joint);
    }
    return { spans, joints };
  }
  private free(claim: Claim, by?: Runner) {
    for (const [runner, taken] of this.claims) if (runner !== by && clash(claim, taken)) return false;
    return true;
  }
  private extend(runner: Runner, more: Claim) {
    const claim = this.claims.get(runner)!;
    claim.spans.push(...more.spans);
    for (const joint of more.joints) claim.joints.add(joint);
  }
  // Who has which part of the track. Moving trains also keep the way to their next signal.
  private survey() {
    this.claims.clear();
    for (const runner of this.runners) if (runner.chain.length) this.claims.set(runner, this.occupied(runner));
    if (!this.auto) return;
    for (const runner of this.claims.keys()) {
      if (!runner.speed) runner.granted = false;
      if (!runner.granted) continue;
      let { run, s } = runner.lead(runner.moving);
      this.extend(runner, this.block(run, s, runner.moving));
      for (let i = 0; i < runner.cleared.size; i++) {
        const next = this.nextSignal(run, s, runner.moving);
        if (!next || !runner.cleared.has(next.signal.id)) break;
        ({ run, s } = next.signal);
        this.extend(runner, this.block(run, s, runner.moving));
      }
    }
  }
  private red(signal: Signal, runner: Runner, way: Way) {
    if (signal.held) return true;
    if (!this.auto || runner.shuttle || runner.works || runner.cleared.has(signal.id)) return false;
    const claim = this.block(signal.run, signal.s, way);
    if (!this.free(claim, runner)) return !runner.sight;
    if (runner.sight) this.see(runner);
    runner.cleared.add(signal.id);
    this.extend(runner, claim);
    return false;
  }
  // The way is free again, so signals count for this train like for any other.
  private see(runner: Runner) {
    runner.sight = false;
    runner.granted = true;
  }
  // How far it is to the next train, or to points that one stands on
  private clearance(runner: Runner, run: Run, s: number, way: Way, reach: number) {
    let best = Infinity;
    const others = this.runners.filter((o) => o !== runner && o.chain.length).map((o) => this.occupied(o));
    for (const { run: now, from, to, away } of this.yard.ahead(run, s, way, reach)) {
      const joint = this.yard.joint(now, way);
      for (const { spans, joints } of others) {
        for (const span of spans) {
          if (span.run !== now) continue;
          const near = way > 0 ? span.a : span.b,
            far = way > 0 ? span.b : span.a;
          if ((far - from) * way > 1) best = Math.min(best, away + Math.max(0, (near - from) * way));
        }
        if (joints.has(joint)) best = Math.min(best, Math.max(0, away + Math.abs(to - from) - fouling));
      }
      if (best < Infinity) break;
    }
    return best;
  }

  // Whether a moving train can still stop before whatever is ahead of it, even if that comes towards it
  roomy(runner: Runner) {
    const { speed, moving } = runner;
    if (!speed) return true;
    const { run, s } = runner.lead(moving),
      needed = (1.5 * speed ** 2) / Math.max(5 * mm, speed / 3) + 2 * distanceKept;
    return this.clearance(runner, run, s, moving, needed + 1) > needed;
  }

  private drive(runner: Runner, dt: number) {
    const on = this.yard.bridges.find((bridge) => this.aboard(runner, bridge));
    if (!runner.speed) runner.berth = on;
    if (on?.moving) {
      runner.state = 'bridge';
      return;
    }
    this.align(runner);
    const wanted = (runner.facing * runner.gear) as Way;
    if (!runner.speed && runner.moving !== wanted) {
      runner.moving = wanted;
      runner.cleared.clear();
      runner.overrun = '';
    }
    const way = runner.moving,
      full = (runner.sight ? Math.min(runner.target, onSight) : runner.target) * kmh,
      goes = runner.running && way === wanted;
    if (!goes && !runner.speed) {
      runner.state = 'stopped';
      return;
    }
    const { run, s } = runner.lead(way),
      free = runner.shuttle || runner.works;
    if (this.auto && !free && (runner.sight || (!runner.speed && !runner.granted))) {
      const claim = this.block(run, s, way);
      if (this.free(claim, runner)) {
        // Right before a signal the free way ends there. Then the way behind it counts.
        if (!runner.sight || (this.nextSignal(run, s, way)?.away ?? Infinity) > 400) {
          this.see(runner);
          this.extend(runner, claim);
        }
      } else if (!runner.sight) {
        runner.state = 'waiting';
        // On a short loop every train can wait for the next one. Then the first of them closes up.
        if (this.safe && !this.runners.some((o) => o.speed && o.party === runner.party) && runner.waits(dt, 1.2)) runner.sight = true;
        return;
      }
    }
    // Express trains accelerate and brake harder, or they would never fit on a table.
    const usual = Math.max(full, runner.speed),
      up = Math.max(3 * mm, usual / 5),
      down = Math.max(5 * mm, usual / 3),
      braking = runner.speed ** 2 / (2 * down);
    const end = this.buffers(run, s, way, braking + 700),
      middle = this.middle(runner, run, s, way, braking + 700);
    let stop = end?.stop ?? Infinity,
      reason: State = end?.pit ? 'pit' : 'buffers';
    // A long engine looks over both ends of the bridge a little.
    if (middle < stop + 2 * overhang) [stop, reason] = [middle, 'bridge'];
    if (runner.until)
      for (const part of this.yard.ahead(run, s, way, braking + 700)) {
        const away = part.run === runner.until.run ? part.away + (runner.until.s - part.from) * way : Infinity;
        if (away < stop) [stop, reason] = [away, 'buffers'];
      }
    if (this.safe) {
      const room = Math.max(0, this.clearance(runner, run, s, way, braking + 700) - distanceKept);
      if (room < stop) [stop, reason] = [room, 'waiting'];
    }
    let from = { run, s },
      away = 0;
    for (;;) {
      const next = this.nextSignal(from.run, from.s, way, braking + 700 - away);
      if (!next) break;
      away += next.away;
      from = { run: next.signal.run, s: next.signal.s };
      if (away - sight > Math.min(stop, braking + 120)) break;
      if (runner.overrun === next.signal.id || !this.red(next.signal, runner, way)) continue;
      const distance = Math.max(0, away - sight);
      // Too late to stop for a signal that changed right in front of the train
      if (runner.speed > 40 && runner.speed ** 2 > 2 * down * 2.4 * Math.max(1, away - 8)) {
        runner.overrun = next.signal.id;
        this.events.push({ type: 'overrun', signal: next.signal, by: runner });
        continue;
      }
      if (distance < stop) {
        stop = distance;
        reason = 'signal';
      }
      break;
    }
    const goal = goes ? full : 0,
      curve = Math.sqrt(2 * down * Math.max(0, stop));
    if (runner.speed > curve) runner.speed = Math.max(curve, runner.speed - down * 2.6 * dt);
    else if (runner.speed > goal) runner.speed = Math.max(goal, runner.speed - down * dt);
    else runner.speed = Math.min(goal, curve, runner.speed + up * dt);
    const distance = Math.min(runner.speed * dt, Math.max(0, stop));
    if (stop < 0.6) {
      runner.speed = 0;
      runner.state = goes ? reason : 'stopped';
      if (reason === 'bridge') {
        runner.berth = this.yard.bridges.find((bridge) => this.aboard(runner, bridge));
        // Whoever drives decides where it goes from here.
        runner.running = false;
      }
      if (!goes || reason === 'bridge') return;
      if (runner.shuttle && runner.waits(dt, 1.8)) runner.gear = -runner.gear as Way;
      // A held signal keeps its train. Behind any other one it can close up.
      else if (this.safe && reason === 'signal' && !runner.sight && !this.runners.some((o) => o.speed && o.party === runner.party) && runner.waits(dt, 1.2)) runner.sight = true;
      return;
    }
    if (runner.speed < 0.5 && !goes) runner.speed = 0;
    runner.state = runner.speed ? 'running' : 'stopped';
    if (!distance) return;
    runner.goes();
    const before = runner.lead(way);
    runner.move(way, distance);
    if (runner.berth && !runner.chain.some((part) => part.run === runner.berth!.deck)) runner.berth = undefined;
    const after = runner.lead(way);
    // Behind the front of the train a signal means nothing to it any more.
    for (const signal of this.yard.signals) {
      if (runner.overrun !== signal.id && !runner.cleared.has(signal.id)) continue;
      const passed =
        (signal.run === before.run && (signal.s - before.s) * way >= -0.5 && (after.run !== before.run || (signal.s - after.s) * way < 0.5)) ||
        (signal.run === after.run && after.run !== before.run && (signal.s - after.s) * way < 0.5);
      if (!passed) continue;
      runner.cleared.delete(signal.id);
      if (runner.overrun === signal.id) runner.overrun = '';
    }
  }

  // "wreckage" is what lies around after a crash. It stops every train that runs into it.
  step(dt: number, wreckage: readonly Obstacle[] = []) {
    const parts = Math.max(1, Math.ceil(dt / 0.017 - 0.01));
    for (let i = 0; i < parts; i++) {
      this.arrived.push(...this.turns(dt / parts));
      this.survey();
      const before = this.runners.map(({ low, chain }) => ({ low, chain: [...chain] }));
      for (const runner of this.runners) {
        if (runner.state === 'wreck' || runner.passes) continue;
        this.drive(runner, dt / parts);
        runner.look();
      }
      if (!this.safe && this.meet(wreckage, before)) break;
    }
    this.show();
  }
  private meet(wreckage: readonly Obstacle[], before: { low: number; chain: Runner['chain'] }[]) {
    const { runners } = this;
    for (const [i, a] of runners.entries()) {
      if (a.state === 'wreck') continue;
      for (let car = 0; car < a.stock.length; car++) {
        if (!a.speed) break;
        const box = boxOf(a, car);
        if (!wreckage.some((part) => overlap(box, part))) continue;
        this.collide(a, car, a, car, a.kmh, [before[i]]);
        return true;
      }
      for (let j = i + 1; j < runners.length; j++) {
        const b = runners[j];
        if (b.state === 'wreck' || (!a.speed && !b.speed)) continue;
        const pair = this.contact(a, b);
        if (!pair) continue;
        const [m, n] = pair,
          p = a.frames[m],
          q = b.frames[n];
        const va = a.kmh * a.moving * a.facing,
          vb = b.kmh * b.moving * b.facing;
        const closing = Math.hypot(va * p.dx - vb * q.dx, va * p.dz - vb * q.dz);
        this.collide(a, m, b, n, closing, [before[i], before[j]]);
        return true;
      }
    }
    return false;
  }
  private collide(a: Runner, m: number, b: Runner, n: number, closing: number, before: { low: number; chain: Runner['chain'] }[]) {
    const part = (runner: Runner, car: number) => ({ runner, car, speed: (runner.speed * unit * runner.moving) * runner.facing });
    const type = closing < gentle ? 'bump' : 'crash';
    this.events.push({ type, a: part(a, m), b: part(b, n), closing });
    [...new Set([a, b])].forEach((runner, i) => {
      if (type === 'bump') return this.halt(runner, before[i]);
      Object.assign(runner, { state: 'wreck', speed: 0, running: false, granted: false });
    });
  }
  private contact(a: Runner, b: Runner): [number, number] | undefined {
    const boxes = b.stock.map((_, i) => boxOf(b, i));
    for (let i = 0; i < a.stock.length; i++) {
      const box = boxOf(a, i);
      const j = boxes.findIndex((part) => overlap(box, part));
      if (j >= 0) return [i, j];
    }
    return;
  }
  // Stop where nothing touches yet.
  private halt(runner: Runner, before: { low: number; chain: Runner['chain'] }) {
    Object.assign(runner, before);
    runner.speed = 0;
    runner.running = false;
    runner.state = 'stopped';
    runner.look();
  }

  // A train on the points, or one that has a clear signal towards them
  busy(points: Points): { by: Runner; on: boolean } | undefined {
    for (const runner of this.runners) {
      if (runner.state === 'wreck') continue;
      for (const { run, a, b } of runner.spans()) {
        const leg = points.legs.includes(run),
          stem = this.yard.joint(run, points.way) === points.joint;
        // The blades and the rails right behind them. On the other side only the last inch counts.
        if (leg && (points.way > 0 ? a : run.length - b) < 195) return { by: runner, on: true };
        if (stem && (points.way > 0 ? run.length - b : a) < 6) return { by: runner, on: true };
      }
    }
    if (this.auto)
      for (const [by, claim] of this.claims) if (by.speed && claim.joints.has(points.joint)) return { by, on: false };
    return;
  }

  // Colors of all signals, seen both ways
  show() {
    const { signals } = this.yard;
    for (const [way, side] of [[1, 'along'], [-1, 'back']] as const) {
      for (const signal of signals) {
        let aspect: Aspect = signal.held ? 'red' : 'green';
        if (aspect === 'green' && this.auto) {
          // The train that comes next decides nothing about its own way.
          const next = this.runners.find((runner) => {
            if (runner.state === 'wreck' || !runner.chain.length || runner.facing * runner.gear !== way) return false;
            const { run, s } = runner.lead(way);
            return this.nextSignal(run, s, way)?.signal === signal;
          });
          if (!next?.cleared.has(signal.id) && !this.free(this.block(signal.run, signal.s, way), next)) aspect = next?.sight || next?.shuttle || next?.works ? 'yellow' : 'red';
        }
        signal[side] = aspect;
      }
      const seen = signals.map((signal) => {
        const next = signal[side] === 'green' && this.nextSignal(signal.run, signal.s, way);
        return !!next && next.signal !== signal && next.signal[side] === 'red';
      });
      signals.forEach((signal, i) => {
        if (seen[i]) signal[side] = 'yellow';
      });
    }
  }
  // The same colors for trains that run to a timetable and only pass by
  watch() {
    const { auto } = this;
    this.auto = true;
    this.claims.clear();
    for (const runner of this.runners) if (runner.chain.length) this.claims.set(runner, this.occupied(runner));
    this.show();
    this.auto = auto;
  }

  private courses = new Map<string, Route>();
  // The line under the middle of its first vehicle
  private under(runner: Runner) {
    const centre = runner.facing > 0 ? runner.high - runner.half * mm : runner.low + runner.half * mm;
    return { centre, part: runner.chain.find(({ run, at }) => centre <= at + run.length) ?? runner.chain.at(-1)! };
  }
  leading = (runner: Runner) => this.under(runner).part.run;
  // Which rails lie ahead of a train and where it is on them
  courseOf(runner: Runner) {
    const { yard } = this,
      { centre, part } = this.under(runner),
      { path } = yard.route(part.run),
      route = this.course(part.run, runner.facing);
    let before = 0;
    for (const run of path) {
      if (run === part.run) break;
      before += run.length;
    }
    const s = before + centre - part.at;
    return { route, distance: (runner.facing > 0 ? s : route.length - s) * unit };
  }
  private course(run: Run, facing: Way) {
    const key = [run.id, facing, this.yard.version].join('/');
    let route = this.courses.get(key);
    if (!route) {
      if (this.courses.size > 60) this.courses.clear();
      route = this.yard.route(run);
      if (facing < 0) route = reversedRoute(route);
      this.courses.set(key, route);
    }
    return route;
  }

  // Let the points lie as the trains stand on them.
  fit(runner: Runner) {
    for (const [i, { run }] of runner.chain.entries()) {
      const next = runner.chain[i + 1]?.run;
      if (!next) break;
      const fork = this.yard.fork(run.line.to, 1);
      if (fork) this.yard.turn(fork, fork.legs.indexOf(next));
      this.yard.trail(run, 1);
    }
  }
  // Whether a train can stand where it is, with some room on both sides
  fits(runner: Runner, margin = 170) {
    const { loops } = this;
    if (loops && !loops(runner.lead(runner.facing).run) && this.fouls(runner, loops)) return false;
    const claim = this.occupied(runner);
    for (const span of claim.spans) {
      span.a -= margin;
      span.b += margin;
    }
    runner.look();
    return !this.runners.some(
      (o) => o !== runner && o.chain.length && o.state !== 'wreck' && (clash(claim, this.occupied(o)) || this.contact(runner, o)),
    );
  }
  // A train that stands so close to points that another one can't pass on the other leg
  fouls = (runner: Runner, over: (run: Run) => boolean) =>
    runner.spans().some(
      ({ run, a, b }) =>
        over(run) ||
        (a < fouling && !!this.yard.fork(run.line.from, 1)?.legs.some((leg) => leg !== run && over(leg))) ||
        (run.length - b < fouling && !!this.yard.fork(run.line.to, -1)?.legs.some((leg) => leg !== run && over(leg))),
    );
  // A free place for a train, as near as possible to where it wants to be
  findRoom(runner: Runner, route: Route, wish: number, facing: Way, margin?: number) {
    const { length, closed } = route,
      [least, most] = this.yard.room(route, runner.size);
    if (most < least) return undefined;
    const old = { low: runner.low, chain: runner.chain, facing: runner.facing };
    for (let d = 0; d <= length; d += 60)
      for (const at of d ? [wish + d, wish - d] : [wish]) {
        if (!closed && (at < least || at > most)) continue;
        runner.place(route, at, facing);
        if (this.fits(runner, margin)) return runner.low;
      }
    Object.assign(runner, old);
    return undefined;
  }
  // Back to where the train began, or near it if somebody stands there now
  goHome(runner: Runner) {
    const { home } = runner;
    if (!home) return;
    runner.state = 'stopped';
    runner.speed = 0;
    runner.running = false;
    runner.gear = 1;
    runner.cleared.clear();
    runner.overrun = '';
    runner.berth = undefined;
    const low = this.findRoom(runner, home.route, home.low, home.facing);
    if (low === undefined) runner.place(home.route, home.low, home.facing);
    // The points under it have to match.
    this.fit(runner);
    runner.moving = runner.facing;
    runner.look();
  }
}
