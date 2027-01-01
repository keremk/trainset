// Signals on Manual: every train has a driver, the player works points and signals, and trains can
// collide. The trains come from Automatic as they stand and move there, and go back the same way.
import * as T from 'three';
import { mm } from '../track/drive.ts';
import { unit } from '../track/network.ts';
import { topSpeed } from '../track/running.ts';
import { furtherTrains, originOf, type OpenProject } from '../railway/projects.ts';
import type { VehicleId } from '../railway/catalog.ts';
import { trainLength } from '../railway/layout.ts';
import { facingBack, railTop, type Frame } from '../railway/line.ts';
import { trainName, type Driver } from '../railway/driver.ts';
import type { Hand } from '../railway/traffic.ts';
import { guestTrain } from '../vehicles/others.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import type { Train } from '../vehicles/train.ts';
import { clamp } from '../render/kit.ts';
import { alreadyThere, type Bridge, type Wish } from './bridge.ts';
import { Dispatcher, type Contact, type Obstacle, type PlayEvent, type Runner } from './dispatcher.ts';
import { Effects, type Burst, type Litter } from './effects.ts';
import { Pileup, type Lying } from './pileup.ts';
import type { Signalling } from './signalling.ts';
import { type Points, type Signal } from './yard.ts';

export interface CrashReport {
  title: string;
  detail: string;
}
export interface PlayHooks {
  sound: (name: 'crash' | 'clank' | 'thud' | 'points' | 'signal' | 'plop' | 'lock', strength: number, at: T.Vector3) => void;
  tell: (text: string) => void;
  // The card after a crash, or nothing when the trains are back
  card: (report?: CrashReport) => void;
  // Point the camera at something for a while. Without a place it goes back to its old view.
  film: (shot?: { target: T.Vector3; eye: T.Vector3; fov: number }) => void;
  // Somebody turned the camera by hand.
  steered: () => boolean;
  // The height of everything on the table, seen from above
  surface: () => (x: number, z: number) => number;
  eye: () => T.Vector3;
}
export class PlayDriver implements Driver {
  readonly name: string;
  readonly train: Train;
  readonly runner: Runner;
  readonly top: number;
  usual: number;
  private play: Play;
  constructor(play: Play, train: Train, runner: Runner, name: string, usual: number) {
    this.play = play;
    this.train = train;
    this.runner = runner;
    this.name = name;
    this.usual = usual;
    this.top = topSpeed(Math.max(usual, 60));
  }
  get speed() {
    return this.runner.target;
  }
  set speed(value) {
    this.runner.target = value;
  }
  get direction() {
    return this.runner.gear;
  }
  set direction(value) {
    this.runner.gear = value < 0 ? -1 : 1;
  }
  // A visitor that still comes down onto the track does as it's told once it is there.
  get running() {
    return (this.play.coming(this.runner) ?? this.runner).running;
  }
  set running(on) {
    if (this.runner.state !== 'wreck') (this.play.coming(this.runner) ?? this.runner).running = on && !this.parked;
  }
  get parked() {
    return this.train.lead < 0 ? 'These cars need an engine. Add one in Build.' : undefined;
  }
  get now() {
    return this.runner.kmh;
  }
  get note() {
    const { state, running } = this.runner;
    if (state === 'wreck') return 'Off the rails';
    if (this.parked) return 'No engine';
    if (this.runner.berth && !this.runner.speed) return 'On the turntable';
    if (state === 'pit') return 'Turntable is away';
    if (!running) return '';
    return state === 'signal' ? 'Red signal' : state === 'waiting' ? 'Track taken' : state === 'buffers' ? 'End of track' : '';
  }
  get distance() {
    return this.runner.distance;
  }
  get course() {
    return this.play.box.courseOf(this.runner);
  }
}

const litterOf = (project: OpenProject): Litter => {
  const id = originOf(project),
    { ambience } = project;
  return id === 'lapland' ? 'presents' : id === 'kyoto' ? 'petals' : ambience === 'alpine' ? 'snow' : ambience === 'prairie' ? 'planks' : 'coal';
};

interface Tape {
  t: number;
  // Place and turn of every car on the table, one after another
  cars: Float32Array;
}
const width = 7;
type Phase = 'driving' | 'crash' | 'wreck' | 'replay' | 'return';

export class Play {
  active = false;
  drivers: PlayDriver[] = [];
  readonly box: Dispatcher;
  phase: Phase = 'driving';
  readonly effects: Effects;
  private signals: Signalling;
  private project: OpenProject;
  private hooks: PlayHooks;
  private scene: T.Scene;
  private library: ModelLibrary;
  private guest?: Train;
  private pile?: Pileup;
  private wrecked = new Set<Runner>();
  private tape: Tape[] = [];
  // World time, which runs slower right after an impact, and real time since then
  private clock = 0;
  private since = 0;
  private impact = { at: 0, x: 0, y: 0, z: 0, strength: 0, heading: 0 };
  private shot = { turn: 0, tilt: 0.35, range: 40, way: 1 };
  private report?: CrashReport;
  private shown = false;
  private played = 0;
  private idle = 0;
  private home: { from: { p: T.Vector3; q: T.Quaternion }[]; to: { p: T.Vector3; q: T.Quaternion }[]; landed: boolean[] } | undefined;

  constructor(scene: T.Scene, library: ModelLibrary, project: OpenProject, signals: Signalling, hooks: PlayHooks) {
    this.scene = scene;
    this.library = library;
    this.project = project;
    this.signals = signals;
    this.hooks = hooks;
    this.box = new Dispatcher(signals.yard, signals.frame);
    this.effects = new Effects(scene, litterOf(project), (x, z, y) => this.groundAt(x, z, y));
  }
  private inside = (x: number, z: number) => {
    const { extent } = this.project.line;
    return Math.abs(x) < extent.x && Math.abs(z) < extent.z;
  };
  private groundAt(x: number, z: number, y: number) {
    const deck = this.signals.rails.near(x, z, 2.2, (dot) => dot.y < y + 0.7)?.dot,
      land = this.inside(x, z) ? this.signals.height(x, z) : -10.2;
    // Inside a tunnel the hill above is not the ground.
    if (deck && land > deck.y + 3) return deck.y - 0.1;
    return Math.max(land, deck ? deck.y - 0.1 : -1e3);
  }

  // Every train goes on just as it was. A layout where no two trains can meet gets a visitor.
  enter(trains: readonly Hand[]) {
    const { box } = this;
    box.runners = [];
    this.wishes.clear();
    this.landing = undefined;
    box.arrived = [];
    this.active = true;
    this.phase = 'driving';
    this.idle = 0;
    this.tape = [];
    this.wrecked.clear();
    this.pile = undefined;
    box.events = [];
    this.drivers = trains.map(({ train, name, runner: from, speed, running, start }) => {
      const runner = box.add(train.stock);
      runner.take(from);
      runner.home = { route: start.route, low: start.facing > 0 ? start.front - runner.size : start.front, facing: start.facing };
      runner.running = running && train.lead >= 0;
      runner.target = speed;
      // The points lie as the train stands on them.
      box.fit(runner);
      return new PlayDriver(this, train, runner, name, speed);
    });
    const regions = box.yard.regions();
    const meet = regions.some(
      (runs) => box.runners.filter((runner) => runs.includes(runner.chain[0].run)).length > 1,
    );
    const guest = meet ? undefined : this.invite(trains[0]);
    for (const { train, runner } of this.drivers) {
      train.path = runner.path;
      if (train !== guest) train.show(true);
      runner.look();
    }
    this.surface = this.hooks.surface();
    this.signals.glowing = true;
    box.show();
  }
  // What the player wants of the turntables as soon as they stop
  private wishes = new Map<Bridge, Wish>();
  private surface = (_x: number, _z: number) => -1e3;
  private invite({ runner: first, speed, running }: Hand) {
    const { project, box } = this,
      route = box.yard.route(box.leading(first)),
      { low } = box.runners[0],
      wish = project.visitor,
      fallback = [...project.service].slice(0, 3) as VehicleId[];
    this.guest ??= guestTrain(this.scene, this.library, project, wish?.service ?? fallback, route.length * unit * 0.36);
    const runner = box.add(this.guest.stock),
      most = route.length - trainLength(this.guest.items) * mm;
    const wishes = route.closed ? [low + route.length / 2] : [most * 0.9, most * 0.1, low + route.length / 2];
    for (const o of box.runners) if (o !== runner) o.look();
    let place: number | undefined;
    for (const at of wishes) place ??= box.findRoom(runner, route, at, 1);
    if (place === undefined) {
      box.runners.pop();
      this.guest.show(false);
      return undefined;
    }
    runner.settle(route, place, 1);
    const driver = new PlayDriver(
      this,
      this.guest,
      runner,
      // The visitor's name comes after those of the layout's own trains.
      trainName(this.guest.items, project.names?.[1 + furtherTrains(project).length]),
      wish?.speed ?? speed,
    );
    if (this.drivers.some((d) => d.name === driver.name)) Object.assign(driver, { name: driver.name + ' 2' });
    driver.speed = driver.usual;
    this.drivers.push(driver);
    // Car by car it comes down onto the track. Then it goes with the others.
    this.guest.show(false);
    this.landing = { train: this.guest, runner, since: 0, landed: 0, running };
    return this.guest;
  }
  private landing?: { train: Train; runner: Runner; since: number; landed: number; running: boolean };
  coming(runner: Runner) {
    return this.landing?.runner === runner ? this.landing : undefined;
  }
  private land(dt: number) {
    const landing = this.landing!,
      { train, runner, running } = landing,
      fall = 0.55;
    landing.since += dt;
    train.cars.forEach((car, i) => {
      const t = clamp((landing.since - i * 0.14) / fall);
      car.visible = t > 0;
      car.position.y += 15 * (1 - t * t);
      if (t < 1 || i < landing.landed) return;
      landing.landed = i + 1;
      this.effects.burst({ at: 0, kind: 'plop', x: car.position.x, y: car.position.y, z: car.position.z, strength: 0.2 });
      this.hooks.sound('plop', 0.3 + 0.3 * (i % 3), car.position);
    });
    train.lie(framesOf(train));
    if (landing.landed < train.cars.length) return;
    this.landing = undefined;
    runner.running = running;
  }
  // Ends Manual. Returns the trains for the signals to take over.
  leave(): Hand[] {
    // After a crash the trains are first put back onto the track.
    if (this.phase !== 'driving') {
      const lost = this.drivers.filter((d) => this.wrecked.has(d.runner) || d.runner.state === 'wreck');
      for (const { runner } of lost) this.box.goHome(runner);
      for (const { train, runner } of lost) {
        train.path = runner.path;
        train.show(true);
        train.rest();
        runner.running = true;
      }
    }
    if (this.landing) {
      const { train, runner, running } = this.landing;
      train.show(true);
      runner.running = running;
      this.landing = undefined;
    }
    const trains = this.drivers.map(({ train, name, runner, speed }) => {
      const { route, low, facing } = runner.home!;
      return { train, name, runner, speed, running: runner.running, start: { route, front: facing > 0 ? low + runner.size : low, facing } };
    });
    this.active = false;
    this.signals.glowing = false;
    this.effects.clear();
    this.effects.log = [];
    this.pile = undefined;
    this.home = undefined;
    this.wrecked.clear();
    this.phase = 'driving';
    this.hooks.card();
    for (const signal of this.box.yard.signals) signal.held = false;
    this.box.yard.version++;
    this.box.runners = [];
    this.drivers = [];
    return trains;
  }

  turn(points: Points) {
    if (!this.active || this.phase !== 'driving') return false;
    const busy = this.box.busy(points);
    if (busy) {
      const { name } = this.drivers.find((d) => d.runner === busy.by)!;
      this.hooks.tell(busy.on ? name + ' is on these points' : 'Set for ' + name + '. Wait until it has passed');
      return false;
    }
    this.box.yard.turn(points);
    const { x, z, y = railTop } = this.signals.frame(this.box.yard.toe(points));
    this.hooks.sound('points', 0.6, point.set(x, y, z));
    this.idle = 0;
    this.box.show();
    return true;
  }
  // Turn a bridge. Returns whether it does that now or as soon as it stops.
  swing(bridge: Bridge, wish: Wish) {
    if (!this.active || this.phase !== 'driving') return false;
    const { box } = this;
    this.idle = 0;
    if (bridge.moving) {
      this.wishes.set(bridge, wish);
      return true;
    }
    const held = box.holds(bridge),
      refuse = (why: string) => {
        this.hooks.tell(why);
        return false;
      };
    if (held) {
      const { name } = this.drivers.find((d) => d.runner === held.by)!;
      return refuse(name + (held.why === 'moves' ? ' is moving on the turntable' : ' is only partly on the turntable'));
    }
    if (bridge.granted(wish) || !box.wish(bridge, wish)) return refuse(alreadyThere);
    this.hooks.sound('points', 0.5, this.pivot(bridge));
    box.show();
    return true;
  }
  private pivot({ table }: Bridge) {
    const { x, z, y = railTop } = this.signals.frame({ ...table, grade: 0 });
    return point.set(x, y, z);
  }
  toggle(signal: Signal) {
    if (!this.active) return;
    signal.held = !signal.held;
    const post = this.signals.posts.find((p) => p.signal === signal)!;
    this.hooks.sound('signal', 0.5, post.at);
    this.idle = 0;
    this.box.show();
  }
  // Nothing moves any more, so the picture can be refined and then stand still.
  get still() {
    return this.idle > 12;
  }

  // Returns how far things moved, for the shadows.
  step(dt: number, time: number) {
    const before = this.clock;
    if (this.phase === 'replay') this.replay(dt);
    else if (this.phase === 'return') this.goBack(dt);
    else {
      this.since += dt;
      const world = dt * this.pace();
      this.clock += world;
      this.box.step(world, this.pile ? this.obstacles() : []);
      for (const bridge of this.box.arrived.splice(0)) {
        this.hooks.sound('lock', 0.6, this.pivot(bridge));
        const wish = this.wishes.get(bridge);
        this.wishes.delete(bridge);
        if (wish !== undefined && !bridge.granted(wish)) this.swing(bridge, wish);
      }
      const events = this.box.events.splice(0);
      for (const event of events) this.meet(event);
      if (this.pile) this.crumple(world);
      for (const { train, runner } of this.drivers)
        if (!this.wrecked.has(runner)) train.update(runner.distance, time, world);
      if (this.landing) this.land(world);
      this.effects.update(world);
      this.record();
      if (this.phase === 'crash' || this.phase === 'wreck') this.watch();
    }
    const moves =
      this.phase === 'crash' ||
      this.phase === 'replay' ||
      this.phase === 'return' ||
      !!this.landing ||
      this.effects.busy ||
      this.box.yard.bridges.some((bridge) => bridge.moving) ||
      this.box.runners.some((runner) => runner.speed > 0 || (runner.running && runner.state !== 'wreck'));
    this.idle = moves ? 0 : this.idle + dt;
    const fastest = this.box.runners.reduce((most, runner) => Math.max(most, runner.speed * unit), 0);
    return this.phase === 'driving' ? fastest * (this.clock - before) : moves ? 0.4 : 0;
  }
  // Slow motion begins with the impact and eases out again.
  private pace() {
    if (this.phase !== 'crash') return 1;
    const t = this.since;
    return t < 1.1 ? 0.2 : t < 2.6 ? 0.2 + 0.8 * ((t - 1.1) / 1.5) ** 1.5 : 1;
  }

  private obstacles(): Obstacle[] {
    return this.pile!.cars.map((car) => {
      const { x, y, z, dx, dz } = this.pile!.lying(car),
        flat = Math.hypot(dx, dz);
      return flat > 0.3
        ? { x, y, z, dx: dx / flat, dz: dz / flat, length: car.length }
        : { x, y, z, dx: 1, dz: 0, length: 3 };
    });
  }
  private meet(event: PlayEvent) {
    if (event.type === 'points') {
      const { x, z, y = railTop } = this.signals.frame(this.box.yard.toe(event.points));
      this.hooks.sound('points', 0.45, point.set(x, y, z));
      return;
    }
    const nameOf = (runner: Runner) => this.drivers.find((d) => d.runner === runner)!.name;
    if (event.type === 'overrun') {
      this.hooks.tell(nameOf(event.by) + ' was too close to stop for that signal');
      return;
    }
    const { a, b, closing } = event,
      at = this.between(a, b);
    if (event.type === 'bump') {
      this.hooks.sound('clank', 0.4, at);
      this.hooks.tell('Buffers touched. Try it faster for a real crash');
      return;
    }
    const strength = clamp((closing - 9) / 110, 0.08, 1);
    const joined = a.runner === b.runner,
      first = !this.pile;
    if (first) {
      const p = a.runner.frames[a.car];
      this.impact = { at: this.clock, x: at.x, y: at.y, z: at.z, strength, heading: Math.atan2(p.dz, p.dx) };
      this.pile = new Pileup(
        { rails: this.signals.rails, height: this.signals.height, inside: this.inside, floor: -10.2 },
        1 + Math.round(closing * 7),
      );
      this.phase = 'crash';
      this.since = 0;
      this.shown = false;
      this.effects.log = [];
      this.report = { title: this.describe(a, b, joined), detail: '' };
      this.report.title += ' at ' + Math.round(closing) + ' km/h';
      this.aim();
    } else {
      this.phase = 'crash';
      this.since = Math.max(this.since, 1.4);
    }
    for (const { runner, car, speed } of joined ? [a] : [a, b]) {
      this.wrecked.add(runner);
      this.pile!.join(runner.id, runner.stock, runner.path, runner.distance, speed, car, closing);
    }
    this.boom('crash', at, strength);
    this.hooks.sound('crash', strength, at);
    this.smokeFromTunnel(a, strength);
  }
  private between(a: Contact, b: Contact) {
    const p = a.runner.frames[a.car],
      q = b.runner.frames[b.car];
    if (a.runner === b.runner) {
      const half = (a.runner.stock[a.car].length / 2) * Math.sign(a.speed || 1);
      return new T.Vector3(p.x + p.dx * half, (p.y ?? railTop) + 1.5, p.z + p.dz * half);
    }
    // The ends of the two cars that are nearest to each other
    let best = Infinity;
    const at = new T.Vector3();
    for (const u of [-1, 0, 1])
      for (const v of [-1, 0, 1]) {
        const lu = (u * a.runner.stock[a.car].length) / 2,
          lv = (v * b.runner.stock[b.car].length) / 2,
          x = p.x + p.dx * lu,
          z = p.z + p.dz * lu,
          x2 = q.x + q.dx * lv,
          z2 = q.z + q.dz * lv,
          d = Math.hypot(x - x2, z - z2);
        if (d >= best) continue;
        best = d;
        at.set((x + x2) / 2, ((p.y ?? railTop) + (q.y ?? railTop)) / 2 + 1.5, (z + z2) / 2);
      }
    return at;
  }
  private describe(a: Contact, b: Contact, joined: boolean) {
    if (joined) return 'Into the wreck';
    const p = a.runner.frames[a.car],
      q = b.runner.frames[b.car],
      dot = p.dx * q.dx + p.dz * q.dz;
    if (Math.abs(dot) < 0.86) return 'Side swipe';
    if (!a.speed || !b.speed) return 'Hit a standing train';
    return dot * a.speed * b.speed < 0 ? 'Head-on' : 'Rear-ended';
  }
  private boom(kind: Burst['kind'], { x, y, z }: { x: number; y: number; z: number }, strength: number) {
    const burst = { at: this.clock, kind, x, y, z, strength };
    this.effects.log.push(burst);
    this.effects.burst(burst);
  }
  private covered = (x: number, z: number, y: number) => this.signals.height(x, z) > y + 3;
  // Nobody sees a crash inside a hill. Smoke comes out at both ends instead.
  private smokeFromTunnel({ runner, car }: Contact, strength: number) {
    const p = runner.frames[car];
    if (!this.covered(p.x, p.z, p.y ?? railTop)) return;
    const { yard } = this.box,
      { rails } = this.signals,
      near = rails.near(p.x, p.z, 5, (dot) => Math.abs(dot.y - (p.y ?? railTop)) < 1.5)?.dot;
    if (!near) return;
    for (const way of [1, -1] as const) {
      search: for (const { run, from, to, away } of yard.ahead(near.run, near.s, way, 5000)) {
        for (let d = 0; d <= Math.abs(to - from); d += 25) {
          const f = this.signals.frame(yard.track.sample(run, from + way * d)),
            y = f.y ?? railTop;
          if (this.covered(f.x, f.z, y)) continue;
          this.boom('portal', { x: f.x, y: y + 1.5, z: f.z }, strength);
          if (way > 0 || away + d < 900) {
            Object.assign(this.impact, { x: f.x, y: y + 1.5, z: f.z });
            this.aim();
          }
          break search;
        }
      }
    }
  }

  private crumple(dt: number) {
    const pile = this.pile!,
      moving = pile.advance(dt);
    for (const { type, strength, x, y, z } of pile.knocks.splice(0)) {
      const power = clamp(strength / 11, 0.05, 1);
      this.hooks.sound(type, power, point.set(x, y, z));
      if (power > 0.14 && !this.covered(x, z, y - 2)) this.boom('knock', { x, y: y - (type === 'thud' ? 1.2 : 0), z }, power);
    }
    if (this.impact.strength > 0.25 && this.since > 0.6 && this.since < 7 && Math.floor(this.clock * 9) !== Math.floor((this.clock - dt) * 9)) {
      const engine = pile.cars.find((car) => car.model.kind === 'Locomotives') ?? pile.cars[0],
        { x, y, z } = pile.lying(engine);
      if (!this.covered(x, z, y)) this.boom('smoke', { x, y: y + 2.4, z }, 0.3);
    }
    this.showPile();
    if (this.report)
      this.report.detail =
        pile.derailed + (pile.derailed === 1 ? ' car' : ' cars') + ' off the rails · ' + this.wrecked.size + (this.wrecked.size === 1 ? ' train' : ' trains');
    if (!this.shown && this.since > 3.4) {
      this.shown = true;
      this.hooks.card(this.report);
    }
    if (!moving && this.phase === 'crash' && this.since > 3.4) {
      this.phase = 'wreck';
      this.hooks.card(this.report);
    }
  }

  private showPile() {
    const pile = this.pile!;
    for (const { train, runner } of this.drivers) {
      if (!this.wrecked.has(runner)) continue;
      const frames: Frame[] = [];
      for (const car of pile.cars)
        if (car.train === runner.id) {
          frames.push(lay(train.cars[car.car], pile.lying(car)));
          train.face(car.car);
        }
      train.lie(frames);
    }
  }

  // Everything that a replay needs: the seconds before the impact, too
  private record() {
    if (this.phase === 'wreck') return;
    const cars = this.drivers.flatMap(({ train }) => train.cars),
      data = new Float32Array(cars.length * width);
    cars.forEach(({ position: p, quaternion: q }, i) => data.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], i * width));
    this.tape.push({ t: this.clock, cars: data });
    if (this.phase === 'driving') while (this.tape.length > 2 && this.tape[1].t < this.clock - 2.4) this.tape.shift();
    else if (this.tape.length > 2400) this.tape.splice(0, 1);
  }
  private blend(frame: Tape, next: Tape, k: number) {
    let i = 0;
    for (const { train } of this.drivers) {
      for (const car of train.cars) {
        car.position.fromArray(frame.cars, i).lerp(point.fromArray(next.cars, i), k);
        car.quaternion.fromArray(frame.cars, i + 3).slerp(turn.fromArray(next.cars, i + 3), k);
        i += width;
      }
      train.lie(framesOf(train));
    }
  }
  watchAgain() {
    if (this.phase === 'crash' && this.shown) {
      // The last cars are still sliding. The recording needs all of it.
      for (let i = 0; i < 600; i++) {
        this.clock += 1 / 60;
        const moving = this.pile!.advance(1 / 60);
        this.showPile();
        this.record();
        if (!moving) break;
      }
      this.pile!.knocks.length = 0;
      this.phase = 'wreck';
    }
    if (this.phase !== 'wreck') return;
    this.phase = 'replay';
    this.played = this.tape[0].t;
    this.since = 0;
    this.effects.clear();
    this.hooks.card();
    // From the other side if possible, lower and closer
    this.aim(true);
  }
  private replay(dt: number) {
    const { tape, effects } = this,
      last = tape.at(-1)!.t,
      left = this.impact.at - this.played;
    // Full speed until just before the impact, then very slow
    const pace = left > 0.35 ? 1 : left > -0.75 ? 0.14 : left > -1.8 ? 0.14 + 0.5 * ((-left - 0.75) / 1.05) : 0.7;
    const before = this.played;
    this.since += dt;
    this.played = Math.min(last, before + dt * pace);
    let i = tape.findIndex(({ t }) => t > this.played);
    if (i < 1) i = tape.length - 1;
    const a = tape[i - 1],
      b = tape[i];
    this.blend(a, b, clamp((this.played - a.t) / Math.max(1e-4, b.t - a.t)));
    for (const burst of effects.log)
      if (burst.at > before && burst.at <= this.played) {
        effects.burst(burst);
        const name = burst.kind === 'crash' ? 'crash' : burst.kind === 'knock' ? 'thud' : undefined;
        if (name) this.hooks.sound(name, burst.strength, point.set(burst.x, burst.y, burst.z));
      }
    effects.update(this.played - before);
    this.watch();
    if (this.played < last - 1e-3) return;
    this.phase = 'wreck';
    this.hooks.card(this.report);
  }

  // Put the trains that crashed back to where they began, or all of them.
  restore(all = false) {
    if (this.phase === 'return' || (this.phase === 'driving' && !all)) return;
    if (this.phase === 'replay') this.blend(this.tape.at(-1)!, this.tape.at(-1)!, 0);
    const { box } = this;
    if (this.landing) {
      this.landing.train.show(true);
      this.landing = undefined;
    }
    if (all) for (const { runner } of this.drivers) this.wrecked.add(runner);
    const cars = this.drivers.filter((d) => this.wrecked.has(d.runner));
    for (const { runner } of cars) runner.state = 'wreck';
    this.home = { from: [], to: [], landed: [] };
    for (const { train } of cars)
      for (const car of train.cars) this.home.from.push({ p: car.position.clone(), q: car.quaternion.clone() });
    for (const { runner } of cars) box.goHome(runner);
    for (const { train, runner } of cars) {
      train.path = runner.path;
      train.update(runner.distance, 0, 0);
      for (const car of train.cars) {
        this.home.to.push({ p: car.position.clone(), q: car.quaternion.clone() });
        this.home.landed.push(false);
      }
    }
    this.pile = undefined;
    this.phase = 'return';
    this.since = 0;
    this.effects.clear();
    this.effects.log = [];
    this.hooks.card();
    this.hooks.film();
  }
  private goBack(dt: number) {
    this.since += dt;
    const { from, to, landed } = this.home!,
      gapBetween = Math.min(0.09, 0.9 / from.length),
      trains = this.drivers.filter((d) => this.wrecked.has(d.runner)),
      long = 0.95;
    let i = 0;
    for (const { train } of trains) {
      for (const car of train.cars) {
        const t = clamp((this.since - i * gapBetween) / long),
          k = t * t * (3 - 2 * t),
          a = from[i],
          b = to[i],
          far = a.p.distanceTo(b.p);
        car.position.lerpVectors(a.p, b.p, k);
        car.position.y += Math.sin(Math.PI * t) * Math.min(16, 5 + far * 0.13);
        car.quaternion.slerpQuaternions(a.q, b.q, k);
        if (t === 1 && !landed[i]) {
          landed[i] = true;
          this.effects.burst({ at: 0, kind: 'plop', x: b.p.x, y: b.p.y, z: b.p.z, strength: 0.2 });
          this.hooks.sound('plop', 0.3 + 0.3 * (i % 3), b.p);
        }
        i++;
      }
      train.lie(framesOf(train));
    }
    this.effects.update(dt);
    if (landed.some((done) => !done)) return;
    for (const { train, runner } of trains) {
      train.show(true);
      train.update(runner.distance, 0, 0);
    }
    this.wrecked.clear();
    this.tape = [];
    this.phase = 'driving';
    this.box.show();
  }

  // A place for the camera beside the track from which nothing hides the impact, now and while
  // it moves around
  private aim(again = false) {
    const { x, y, z, heading, strength } = this.impact,
      eye = this.hooks.eye(),
      now = Math.atan2(eye.z - z, eye.x - x),
      range = again ? 25 + 10 * strength : 34 + 15 * strength,
      parts = 36;
    const needed = Array.from({ length: parts }, (_, i) => this.lowest(x, y + 0.6, z, (i * 2 * Math.PI) / parts, range));
    let best = Infinity;
    for (let i = 0; i < parts; i++)
      for (const way of [1, -1]) {
        const turn = (i * 2 * Math.PI) / parts,
          // Three-quarter views from beside the track show most.
          off = Math.abs(Math.sin(turn - heading)),
          side = Math.sign(Math.sin(turn - heading)) || 1;
        let most = 0;
        for (let k = -1; k <= 4; k++) most = Math.max(most, needed[(i + way * k + parts) % parts]);
        const cost =
          Math.max(0, most - 0.42) * 3 +
          Math.abs(off - 0.82) * 1.2 +
          (again ? (side === -this.seen ? 0 : 0.5) : (1 - Math.cos(turn - now)) * 0.3) +
          (way === this.shot.way ? 0 : 0.01);
        if (cost >= best) continue;
        best = cost;
        this.shot = { turn, tilt: clamp(Math.max(again ? 0.2 : 0.33, most + 0.06), 0.15, 1.25), range, way };
        this.side = side;
      }
    this.seen = this.side;
    this.film(0);
  }
  // The side of the track that the camera was on
  private seen = 1;
  private side = 1;
  // The lowest angle from which a camera in this direction sees the place
  private lowest(x: number, y: number, z: number, turn: number, range: number) {
    const u = Math.cos(turn),
      v = Math.sin(turn);
    let incline = 0;
    for (let d = 4; d < range + 4; d += 0.8)
      // The view is wide, so look a little to both sides as well.
      for (const w of d > 9 ? [-2.5, 0, 2.5] : [0])
        incline = Math.max(incline, (this.surface(x + u * d - v * w, z + v * d + u * w) + 0.5 - y) / d);
    return Math.atan(incline);
  }
  private film(t: number) {
    const { turn, tilt, range, way } = this.shot,
      a = turn + way * 0.6 * (1 - Math.exp(-0.13 * t)),
      r = range * (1 - 0.13 * clamp(t / 3)),
      // The ground shakes for a moment.
      shake = this.phase === 'replay' || calm.matches ? 0 : this.impact.strength * 0.9 * Math.exp(-t * 3.2);
    const target = new T.Vector3(this.impact.x, this.impact.y - 0.4, this.impact.z);
    target.x += shake * Math.sin(t * 71);
    target.y += shake * Math.sin(t * 53 + 1);
    this.hooks.film({
      target,
      eye: new T.Vector3(
        target.x + r * Math.cos(tilt) * Math.cos(a),
        target.y + r * Math.sin(tilt),
        target.z + r * Math.cos(tilt) * Math.sin(a),
      ),
      fov: 38,
    });
  }
  private watch() {
    if (!this.hooks.steered()) this.film(this.phase === 'replay' ? Math.max(0, this.since - 1.5) : this.since);
  }
  get trains() {
    return this.drivers.map((d) => d.train);
  }
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const point = new T.Vector3(),
  turn = new T.Quaternion(),
  f = new T.Vector3(),
  u = new T.Vector3(),
  r = new T.Vector3(),
  basis = new T.Matrix4(),
  tilt = new T.Quaternion(),
  long = new T.Vector3(1, 0, 0);
function frameOf(car: T.Object3D): Frame {
  f.set(1, 0, 0).applyQuaternion(car.quaternion);
  const flat = Math.hypot(f.x, f.z) || 1;
  return { x: car.position.x, y: car.position.y, z: car.position.z, dx: f.x / flat, dz: f.z / flat, pitch: Math.asin(clamp(f.y, -1, 1)) };
}
// Where the vehicles of a train lie, looking to its front
const framesOf = ({ cars, items }: Train) => cars.map((car, i) => (items[i].turned ? facingBack(frameOf(car)) : frameOf(car)));
function lay(car: T.Object3D, { x, y, z, dx, dy, dz, roll }: Lying): Frame {
  f.set(dx, dy, dz).normalize();
  r.set(-f.z, 0, f.x).normalize();
  u.crossVectors(r, f);
  basis.makeBasis(f, u, r);
  car.quaternion.setFromRotationMatrix(basis).multiply(tilt.setFromAxisAngle(long, roll));
  car.position.set(x, y, z);
  return frameOf(car);
}
