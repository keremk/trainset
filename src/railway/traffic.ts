// All trains of a layout while the signals are on Automatic: who has rails of its own, who shares
// them, and who stays parked. Build adds trains, takes them away and couples cars. Every train
// keeps its place meanwhile, and also when the player takes the signals and gives them back.
import { Dispatcher, type Runner } from '../play/dispatcher.ts';
import { alreadyThere, type Bridge, type Wish } from '../play/bridge.ts';
import { legOf, otherRoute, type Points, type Way, type Yard } from '../play/yard.ts';
import type { RailPoint, Route, Run } from '../track/network.ts';
import { everyRun, separateLoops, unit } from '../track/network.ts';
import { mm } from '../track/drive.ts';
import { halfEngine, type RouteService } from '../track/running.ts';
import type { Train } from '../vehicles/train.ts';
import { trainNames } from './driver.ts';
import { hasEngine, type Formation, type Layout, type Stand, type Vehicle } from './layout.ts';
import { offsets, wrap, type Frame, type Movement } from './line.ts';
import { catalog } from './catalog.ts';
import type { OpenProject } from './projects.ts';
import { Depot, YardTrain, yardSpeed } from './depot.ts';
import {
  LoopTrain,
  MainTrain,
  ParkedTrain,
  SharedTrain,
  lap,
  placeOf,
  runOthers,
  type Other,
  type Place,
  type Scheduled,
  type Table,
} from './timetable.ts';

interface Post {
  id: string;
  train: Train;
  runner: Runner;
  place: Place;
  name: string;
  usual: number;
  driver?: Scheduled;
  // A new train has not moved yet, so it can still go where there is room.
  fresh: boolean;
  // Where it began
  start: Place;
}
// A train as Automatic and Manual give it to each other, just as it stands and moves
export interface Hand {
  train: Train;
  name: string;
  runner: Runner;
  // What its driver wants, in km/h
  speed: number;
  running: boolean;
  start: Place;
}
// The name of the train that isn't part of the layout
const visitor = 'visitor';
export interface Told {
  route?: string;
  waits?: boolean;
  refused?: string;
}

export class Traffic {
  readonly table: Table;
  readonly box: Dispatcher;
  drivers: Scheduled[] = [];
  // The train on the timetable, when it has those rails for itself
  main?: MainTrain;
  private posts: Post[] = [];
  private others: Other[] = [];
  private shared: SharedTrain[] = [];
  // The roundhouses, and the stall of each engine there
  private depots: Depot[] = [];
  private homes = new Map<string, string>();
  private project: OpenProject;
  private base: Pick<Layout, 'trains'>;
  private motion: Movement;
  private service?: RouteService;
  private make: (cars: Vehicle[]) => Train;
  // The closed routes that trains can share, and the lines of the timetable and of every loop
  private rings: Route[];
  private lines = new Map<Run, string>();
  // The route that the points are set for while trains share the timetable's rails. Some points may
  // still lie for the one before.
  private ring?: Route;
  private earlier?: Route;
  private set = new Map<Scheduled | string, string>();
  // Where trains stood that were taken off. An undone removal puts them back there.
  private left = new Map<string, Place>();

  constructor(
    project: OpenProject,
    base: Pick<Layout, 'trains'>,
    table: Table,
    motion: Movement,
    service: RouteService | undefined,
    yard: Yard,
    frame: (p: RailPoint) => Frame,
    make: (cars: Vehicle[]) => Train,
  ) {
    this.project = project;
    this.base = base;
    this.table = table;
    this.motion = motion;
    this.service = service;
    this.make = make;
    this.box = new Dispatcher(yard, frame);
    this.box.safe = true;
    const { line } = project,
      separate = separateLoops(line);
    this.rings = [...line.routes, ...line.circuits.filter((c) => !separate.includes(c))].map(({ id }) => line.route(id)).filter((r) => r.closed);
    for (const run of everyRun(line)) this.lines.set(run, 'line:' + run.id);
    for (const { id } of separate) for (const run of line.route(id).path) this.lines.set(run, id);
    for (const { id } of line.routes) for (const run of line.route(id).path) this.lines.set(run, 'main');
    for (const { path } of this.rings) for (const run of path) this.lines.set(run, 'main');
    // The tracks around a turntable belong together, except those that a timetable or a loop uses.
    for (const { id, deck, tracks } of line.turntables)
      for (const run of [deck, ...tracks.map((t) => t.run)]) if (waits(this.lines.get(run)!)) this.lines.set(run, 'table:' + id);
    this.box.loops = this.circles;
  }
  get trains() {
    return this.posts.map((p) => p.train);
  }
  trainOf = (id: string) => this.posts.find((p) => p.id === id)?.train;
  idOf = (train: Train) => this.posts.find((p) => p.train === train)?.id;
  // The line that a train stands on with its front
  private front = ({ runner }: Post) => (runner.facing > 0 ? runner.chain.at(-1)! : runner.chain[0]).run;
  private party = (post: Post) => this.lines.get(this.front(post))!;
  private circles = (run: Run) => this.lines.get(run) !== 'main' ? !waits(this.lines.get(run)!) : this.rings.some((r) => r.path.includes(run));

  // Where a train begins that nobody has moved yet
  private begin({ id, stand }: Formation): Place {
    const { line } = this.project,
      last = this.left.get(id);
    if (last) return { ...last };
    if (stand) return { route: line.route(stand.on), front: stand.front, facing: stand.facing };
    const { service, motion } = this,
      first = this.base.trains.find((t) => !t.stand)?.cars;
    return service
      ? { route: service.drive.route, front: service.drive.front, facing: 1 }
      : { route: line.route(line.routes[0].id), front: wrap(motion.distance + (first ? halfEngine(first) : 0)) * mm, facing: 1 };
  }

  // Take over the trains of a layout after it was opened or changed.
  sync(formations: readonly Formation[]) {
    const { project, box } = this,
      before = new Map(this.posts.map((p) => [p.id, p])),
      names = trainNames(formations, this.base, project.names);
    box.runners = [];
    this.posts = formations.map((formation, i) => {
      const { id, cars } = formation,
        old = before.get(id);
      before.delete(id);
      const place = old?.driver?.place ?? old?.place ?? this.begin(formation);
      if (old && old.train.items !== cars) {
        place.front += place.facing * shift(old.train.items, cars);
        old.train.configure(cars);
      }
      const train = old?.train ?? this.make(cars),
        runner = box.add(train.stock),
        wish = project.others?.find((o) => o.loop === formation.stand?.on);
      this.put(runner, place);
      return {
        id,
        train,
        runner,
        place,
        name: names[i],
        usual: old?.usual ?? (this.base.trains.some((t) => t.id === id) ? wish?.speed : undefined) ?? project.speed,
        driver: old?.driver,
        fresh: !old,
        start: old?.start ?? place,
      };
    });
    for (const { id, train, driver, place } of before.values()) {
      this.left.set(id, driver?.place ?? place);
      train.remove();
    }
    this.settle();
    for (const post of this.posts) if (post.fresh) post.start = { ...post.place };
    this.assign();
    this.show();
  }

  // The trains for Manual
  give(): Hand[] {
    this.follow();
    return this.posts.map(({ train, name, runner, driver, start }) => {
      const d = driver!;
      if (runner.passes) {
        runner.gear = d.direction < 0 ? -1 : 1;
        runner.moving = (runner.facing * runner.gear) as Way;
        runner.speed = (Math.abs(d.now) * mm) / 3.6;
      }
      // An engine at the turntable has a job here. In Manual it finishes only the move it is in.
      return { train, name, runner, speed: d.speed, running: d instanceof YardTrain ? runner.speed > 0 : d.running, start };
    });
  }
  // The trains come back and go on from where they are. One that stands where trains only wait goes
  // back to where it began, or to the free place nearest to that.
  take(hands: readonly Hand[]) {
    const { box, motion, service } = this,
      lost: Post[] = [];
    for (const { train, name, runner: from, speed, running, start } of hands) {
      let post = this.posts.find((p) => p.train === train);
      if (!post) {
        post = { id: visitor, train, runner: box.add(train.stock), place: start, start, name, usual: speed, fresh: false };
        this.posts.push(post);
      }
      const { runner, driver } = post;
      runner.take(from);
      post.place = placeOf(box, runner);
      if (running) this.table.still = false;
      if (driver) {
        driver.speed = speed;
        if (running) driver.paused = false;
        if (runner.passes) driver.direction = runner.gear;
      }
      if (!(driver instanceof ParkedTrain) && hasEngine(train.items) && !this.settled(post)) lost.push(post);
    }
    for (const post of lost) {
      const { runner, train, start } = post;
      if (box.findRoom(runner, start.route, lowOf(start, runner), start.facing) === undefined) continue;
      runner.speed = 0;
      runner.gear = 1;
      runner.moving = runner.facing;
      post.place = placeOf(box, runner);
      train.rest();
    }
    this.settle();
    this.assign();
    if (this.main) {
      const { runner } = this.posts.find((p) => p.driver === this.main)!;
      if (service) Object.assign(service.drive, { direction: motion.direction, speed: runner.speed, wait: 0 });
    }
    // Two trains that are about to meet stop first, and set off again one after the other.
    for (const { runner, driver } of this.posts) if (!runner.passes && !(driver instanceof YardTrain) && !box.roomy(runner)) runner.speed = 0;
    this.show();
  }
  // The plan moved the train of the timetable. It goes on from there, if its route is free.
  meet({ route: id, front, pending, direction }: { route: string; front: number; pending?: string; direction: number }) {
    const { main, service, motion, box } = this,
      post = this.posts.find((p) => p.driver === (main ?? this.drivers[0])),
      route = this.project.line.route(id);
    if (!post) return false;
    const { runner, train } = post;
    if (main) {
      if (!this.clear(route, this.posts.filter((p) => p.driver instanceof ParkedTrain))) return false;
      if (service) {
        service.stand(route, front);
        if (pending) service.choose(pending);
        service.drive.direction = direction < 0 ? -1 : 1;
      } else motion.distance = front * unit - halfEngine(train.items);
      motion.direction = direction < 0 ? -1 : 1;
    } else {
      // Trains that share a loop make room for it only where there is some.
      if (!(post.driver instanceof SharedTrain) || post.driver instanceof ParkedTrain || !this.rings.some((r) => r.name === route.name)) return false;
      if (box.findRoom(runner, route, front - runner.size, 1) === undefined) return false;
      runner.speed = 0;
      runner.moving = runner.facing;
      runner.berth = undefined;
      runner.granted = runner.sight = false;
      runner.cleared.clear();
      post.place = placeOf(box, runner);
      this.assign();
    }
    train.rest();
    this.show();
    return true;
  }
  // Whether a train can go on by itself from where it is: on rails that it can go around on, or at a turntable
  private settled(post: Post) {
    const { runner } = post,
      party = this.party(post);
    return runner.chain.every(({ run }) => this.lines.get(run) === party) && (party.startsWith('table:') || this.circles(runner.lead(runner.moving).run));
  }
  // Every train goes back to where it began. The route that somebody chose still counts.
  home() {
    const { box, service, motion } = this,
      next = this.main && service?.drive.pending;
    for (const { runner } of this.posts) runner.chain = [];
    for (const post of this.posts) {
      const { runner, train, start, driver } = post;
      this.put(runner, start);
      // The visitor makes room for everybody else.
      if (post.id === visitor) box.findRoom(runner, start.route, runner.low, start.facing);
      runner.speed = 0;
      runner.gear = 1;
      runner.moving = runner.facing;
      runner.berth = undefined;
      runner.granted = runner.sight = false;
      runner.cleared.clear();
      post.place = placeOf(box, runner);
      if (driver && runner.passes) driver.direction = 1;
      train.rest();
    }
    this.settle();
    this.assign();
    if (this.main && service) {
      Object.assign(service.drive, { direction: 1, speed: 0, wait: 0 });
      if (next) service.choose(next);
    }
    motion.direction = 1;
    this.show();
  }
  // The visitor leaves before somebody builds.
  dismiss() {
    const i = this.posts.findIndex((p) => p.id === visitor);
    if (i < 0) return;
    const [{ train, runner }] = this.posts.splice(i, 1);
    this.box.runners.splice(this.box.runners.indexOf(runner), 1);
    train.show(false);
    this.assign();
    this.show();
  }
  private put(runner: Runner, { route, front, facing }: Place) {
    const low = facing > 0 ? front - runner.size : front,
      [least, most] = this.box.yard.room(route, runner.size);
    runner.place(route, route.closed ? low : Math.max(least, Math.min(low, most)), facing);
    runner.look();
  }
  // Trains that grew, and trains that begin where another one stands now, get a free place.
  private settle() {
    const { box } = this;
    for (const post of [...this.posts].sort((a, b) => Number(a.fresh) - Number(b.fresh))) {
      const { runner, place } = post;
      // Trains can wait close behind each other. A new one gets more room.
      if (box.fits(runner, post.fresh ? undefined : 40)) continue;
      const wish = runner.low,
        low = [170, 80, 30].reduce<number | undefined>((found, margin) => found ?? box.findRoom(runner, place.route, wish, place.facing, margin), undefined);
      if (low === undefined && !box.fits(runner, 0)) this.closeUp(post);
      else if (low !== undefined) post.place = { ...place, front: place.facing > 0 ? low + runner.size : low };
      if (runner.low !== wish) {
        runner.speed = 0;
        post.train.rest();
      }
      runner.look();
    }
  }
  // No gap on the loop is long enough. The other trains make room, and every one stays in its order.
  private closeUp(post: Post) {
    const { box } = this,
      party = this.party(post),
      members = this.posts.filter((p) => this.party(p) === party && this.circles(this.front(p))),
      loops = party === 'main' ? [...this.rings].sort((a, b) => b.length - a.length) : [post.place.route],
      ring = loops.find((r) => r.closed && members.every((p) => along(r, p.runner) !== undefined)) ?? loops[0];
    if (!ring?.closed || !members.includes(post)) return;
    const { length } = ring,
      start = lowOn(ring, post.runner, box),
      // Where each of them stands, counted from the train that needs the room
      row = members
        .map((p) => ({ runner: p.runner, post: p, low: p === post ? 0 : (lowOn(ring, p.runner, box) - start + 2 * length) % length }))
        .sort((a, b) => a.low - b.low),
      gap = Math.min(60, (length - row.reduce((sum, { runner }) => sum + runner.size, 0)) / row.length);
    if (gap < 0) return;
    for (let i = 1, end = row[0].runner.size + gap; i < row.length; end = row[i].low + row[i++].runner.size + gap) row[i].low = Math.max(row[i].low, end);
    for (let i = row.length - 1, end = length - gap; i; end = row[i--].low - gap) row[i].low = Math.min(row[i].low, end - row[i].runner.size);
    for (const { runner, post, low } of row) {
      runner.place(ring, start + low, runner.facing);
      runner.speed = 0;
      runner.look();
      post.place = placeOf(box, runner);
    }
  }

  // Who drives how
  private assign() {
    const parties = new Map<string, Post[]>();
    for (const post of this.posts) {
      const key = this.party(post);
      parties.set(key, [...(parties.get(key) ?? []), post]);
    }
    this.main = undefined;
    this.others = [];
    this.shared = [];
    for (const { crew } of this.depots) for (const who of crew) if (who.home) this.homes.set(this.idOf(who.train) ?? '', who.home.run.id);
    this.depots = [];
    const drivers = new Map<Post, Scheduled>();
    for (const [key, posts] of parties) {
      const bridge = key.startsWith('table:') && this.box.yard.bridges.find((b) => key === 'table:' + b.table.id);
      if (bridge) {
        this.shed(posts, bridge, drivers);
        continue;
      }
      const pulls = posts.filter((p) => hasEngine(p.train.items)),
        circle = pulls.filter((p) => this.circles(this.front(p))),
        // On a siding a train can only wait, unless it has the timetable for itself.
        movers = key.startsWith('line:') ? [] : circle.length ? circle : pulls.slice(0, 1),
        still = posts.filter((p) => !movers.includes(p)),
        spot = key === 'main' && movers.length === 1 ? this.timetabled(movers[0], still) : undefined,
        blocked = still.some((p) => this.box.fouls(p.runner, this.circles));
      for (const post of still) drivers.set(post, this.parked(post));
      if (spot) drivers.set(movers[0], this.alone(movers[0], spot));
      else if (key !== 'main' && movers.length === 1 && !still.length) drivers.set(movers[0], this.around(movers[0], key));
      else {
        // One train can go to and fro between trains that stand in the way. More of them can't.
        const shuttles = blocked || !circle.length;
        movers.forEach((post, i) => drivers.set(post, shuttles && i ? this.parked(post, 'Another train stands in the way.') : this.together(post, key, shuttles)));
      }
    }
    this.posts.forEach((post) => {
      const driver = drivers.get(post)!,
        old = post.driver;
      if (old && old !== driver) {
        driver.speed = old.speed;
        driver.paused = old.paused;
      }
      (driver as { name: string }).name = post.name;
      post.driver = driver;
      post.runner.works = driver instanceof YardTrain;
      post.runner.passes = !this.shared.includes(driver as SharedTrain) && !post.runner.works;
      if (post.runner.passes) post.runner.party = '';
    });
    this.drivers = this.posts.map((p) => p.driver!);
    const sharers = this.posts.filter((p) => p.runner.party === 'main');
    if (sharers.length) {
      const now = this.service?.drive.route;
      this.ring = this.rings.find((r) => r.name === (this.ring ?? now)?.name) ?? this.rings.find((r) => sharers.some((p) => r.path.includes(this.front(p))));
    } else this.ring = undefined;
    this.earlier = undefined;
    // They all go the way that the first of them goes.
    for (const driver of this.shared) if (!driver.runner.shuttle) {
      const first = this.shared.find((o) => o.runner.party === driver.runner.party)!;
      driver.runner.gear = (first.runner.gear * first.runner.facing * driver.runner.facing) as Way;
    }
    this.box.auto = this.shared.length > 0;
    this.set.clear();
  }
  // Engines that fit on the bridge go out by themselves. Everything else around it only stands there.
  private shed(posts: readonly Post[], bridge: Bridge, drivers: Map<Post, Scheduled>) {
    const { box, table } = this,
      crew: YardTrain[] = [];
    for (const post of posts) {
      const { runner, train, name, usual, driver } = post;
      if (!hasEngine(train.items) || !box.carries(runner, bridge)) {
        drivers.set(post, this.parked(post, hasEngine(train.items) ? 'This train is too long for the turntable.' : undefined));
        continue;
      }
      runner.moving = (runner.facing * runner.gear) as Way;
      train.path = runner.path;
      const who = new YardTrain(table, box, runner, train, name, Math.min(usual, yardSpeed));
      // One engine is at work when a layout opens. The others wait for somebody to start them.
      who.paused = driver ? driver.paused : crew.some((o) => !o.paused);
      crew.push(who);
      drivers.set(post, who);
    }
    const outlets = bridge.table.tracks.filter(({ run, way }) => this.lines.get(run) === 'table:' + bridge.table.id && this.leads(run, way));
    this.depots.push(new Depot(box, bridge, crew, outlets, this.homes, (who) => posts.find((p) => p.train === who.train)?.id ?? ''));
  }
  // Whether a line goes on at the end that is away from the turntable
  private leads(run: Run, way: Way) {
    const { yard } = this.box,
      joint = yard.joint(run, way);
    return yard.track.runs.some((r) => r !== run && (r.line.from === joint || r.line.to === joint));
  }
  atTurntable = (on: string) => !!this.project.line.turntables.some((t) => on === 'line:' + t.id || (on.startsWith('line:') && t.tracks.some((c) => 'line:' + c.run.id === on && waits(this.lines.get(c.run)!))));
  // What the player wants a bridge to do. It may have to wait for an engine at work.
  swing(bridge: Bridge, wish: Wish): Told {
    const { box } = this,
      turn = () => box.wish(bridge, wish),
      depot = this.depots.find((d) => d.bridge === bridge),
      busy = depot?.busy ?? this.posts.find((p) => p.runner === box.holds(bridge)?.by);
    if (bridge.granted(wish)) return { refused: alreadyThere };
    if (depot) return depot.ask(turn) === 'now' ? {} : { waits: true, refused: busy && busy.name + ' needs the turntable first' };
    return turn() ? {} : { refused: busy ? busy.name + ' is on the turntable' : 'The turntable is still turning' };
  }
  // Bridges also turn while every train stands still. Returns whether one did.
  turn(dt: number) {
    const { box } = this;
    if (!box.yard.bridges.some((b) => b.moving)) return false;
    box.arrived.push(...box.turns(dt));
    this.draw();
    return true;
  }
  // The place of a train on a route of the timetable that no parked train is in the way of
  private timetabled({ runner }: Post, still: readonly Post[]): { route: Route; front: number } | undefined {
    const { line } = this.project,
      now = this.service?.drive.route.name,
      routes = line.routes.map(({ id }) => line.route(id)).sort((a, b) => Number(b.name === now) - Number(a.name === now) || Number(b.closed) - Number(a.closed));
    if (runner.facing < 0) return;
    for (const route of routes) {
      if (!this.clear(route, still)) continue;
      const low = along(route, runner);
      if (low === undefined) continue;
      const front = low + runner.size;
      return { route, front: route.closed ? front % route.length : front };
    }
    return;
  }
  private clear = (route: Route, still: readonly Post[]) => !still.some((p) => this.box.fouls(p.runner, (run) => route.path.includes(run)));
  private alone(post: Post, { route, front }: { route: Route; front: number }) {
    const { service, motion, project, table } = this,
      { items } = post.train;
    if (service) {
      service.setTrain(items);
      if (service.drive.route.name !== route.name || Math.abs(service.drive.front - front) > 0.01) service.stand(route, front);
    } else if (Math.abs(wrap(motion.distance + halfEngine(items)) * mm - front) > 0.01) motion.distance = front * unit - halfEngine(items);
    post.train.path = service?.path;
    const first = !this.drivers.length;
    this.main =
      post.driver instanceof MainTrain
        ? post.driver
        : new MainTrain(table, motion, project.line.route(project.line.routes[0].id), post.train, post.name, first ? project.speed : post.usual);
    // The address of the page can say how the first train runs.
    if (!post.driver && !first) Object.assign(this.main, { speed: post.usual, direction: 1, paused: false });
    else if (post.driver && post.driver !== this.main) this.main.direction = post.driver.direction < 0 ? -1 : 1;
    return this.main;
  }
  private around({ train, runner, usual, name, driver }: Post, id: string) {
    const front = runner.facing > 0 ? runner.high : runner.low,
      other = lap(this.project, train, id, { front, facing: runner.facing }, usual);
    other.direction = driver?.direction ?? 1;
    this.others.push(other);
    return new LoopTrain(this.table, other, name);
  }
  private together(post: Post, party: string, shuttle: boolean) {
    const { runner, train, name, usual, driver } = post;
    Object.assign(runner, { party, shuttle });
    runner.gear = driver && driver.direction < 0 ? -1 : 1;
    runner.moving = (runner.facing * runner.gear) as Way;
    train.path = runner.path;
    const shared = new SharedTrain(this.table, this.box, runner, train, name, usual);
    this.shared.push(shared);
    return shared;
  }
  private parked({ runner, train, name, usual }: Post, why?: string) {
    train.path = runner.path;
    return new ParkedTrain(
      this.table,
      this.box,
      runner,
      train,
      name,
      usual,
      train.lead < 0 ? 'These cars need an engine. Add one in Build.' : (why ?? 'This train waits on a siding.') + ' Set the signals to Manual to drive it.',
    );
  }

  // Returns how far the fastest train went, for the shadows.
  step(dt: number, time: number) {
    const { motion, main, box } = this,
      before = motion.distance;
    if (main) {
      motion.advance(dt);
      main.train.update(motion.distance, time, dt);
    }
    runOthers(this.others, dt, time);
    for (const { train, runner } of this.standing()) train.update(runner.distance, time, dt);
    const crews = this.depots.flatMap((d) => d.crew);
    if (this.shared.length || crews.length || box.yard.bridges.some((b) => b.moving)) {
      for (const driver of this.shared) {
        driver.runner.running = driver.running;
        driver.runner.target = driver.speed;
      }
      this.follow();
      this.arrange();
      for (const depot of this.depots) depot.step(dt);
      box.step(dt);
      if (!this.shared.length) box.watch();
      for (const { train, runner } of [...this.shared, ...crews]) train.update(runner.distance, time, dt);
    } else this.show();
    const fastest = Math.max(0, ...this.drivers.map((d) => (d === main ? 0 : d.now)));
    return Math.max(main ? Math.abs(motion.distance - before) : 0, (fastest / 3.6) * dt);
  }
  private standing = () => this.drivers.filter((d) => d instanceof ParkedTrain);
  // Draw all trains where they are.
  draw(time = 0) {
    for (const { train, distance } of this.drivers) train.update(distance, time, 0);
  }
  // The signals see trains that a timetable moves, too.
  private follow() {
    for (const { driver, runner } of this.posts) if (runner.passes && !(driver instanceof ParkedTrain)) this.put(runner, driver!.place);
  }
  // Let the points and signals show where the trains are.
  show() {
    this.follow();
    this.arrange();
    this.box.watch();
  }
  // Set the points as the trains need them, once for each route.
  private arrange() {
    const { yard } = this.box;
    let changed = false;
    const set = (key: Scheduled | string, { name, path, closed }: Route) => {
      if (this.set.get(key) === name) return;
      this.set.set(key, name);
      yard.arrange(path.map((run) => run.id), closed);
      changed = true;
    };
    for (const driver of this.drivers)
      if (driver instanceof YardTrain) continue;
      else if (!(driver instanceof SharedTrain)) set(driver, driver.place.route);
      else if (driver.runner.party && driver.runner.party !== 'main') set(driver.runner.party, this.project.line.route(driver.runner.party));
    // Where a train stands on points, its own way counts.
    if (changed) for (const { runner } of this.posts) this.box.fit(runner);
    this.lead();
  }
  // Points under a train, or right before it, turn when it has passed.
  private lead() {
    const { ring, box } = this;
    if (!ring) return;
    const over = ring.path.map((run) => run.id);
    let waits = false;
    for (const points of box.yard.points) {
      const leg = legOf(points, over);
      if (leg === undefined || leg === points.set) continue;
      if (box.busy(points)) waits = true;
      else box.yard.turn(points, leg);
    }
    if (!waits) this.earlier = undefined;
  }
  // The route that the timetable's rails are set for
  get route(): { name: string; next?: string; over?: readonly string[] } | undefined {
    const { line } = this.project;
    if (line.routes.length < 2) return;
    const name = (id: string) => [...line.routes, ...line.circuits].find((r) => r.id === id)!;
    if (this.main && this.service) {
      const { route, pending } = this.service.drive;
      return { name: name(route.name).name, next: pending && name(pending).name, over: pending ? name(pending).over : undefined };
    }
    if (!this.ring) return;
    const { name: title, over } = name(this.ring.name);
    return this.earlier ? { name: name(this.earlier.name).name, next: title, over } : { name: title };
  }
  // Whether this train takes part in that
  routed = (i: number) => this.drivers[i] === this.main || (!!this.ring && this.posts[i]?.runner.party === 'main');
  // A tap on points. The timetable takes its route over the other leg.
  choose(points: Points): Told {
    const { line } = this.project,
      { service, ring } = this;
    if (this.main && service) {
      const { drive } = service,
        next = otherRoute(line, drive.pending ?? drive.route.name, points);
      if (!next) return { refused: 'The timetable never uses the other track here. Set the signals to Manual to use it.' };
      const route = line.route(next),
        there = this.posts.find((p) => p.driver instanceof ParkedTrain && !this.clear(route, [p]));
      if (there) return { refused: there.name + ' stands on the other track.' };
      drive.select(next);
      this.show();
      return { route: next, waits: !!drive.pending && legOf(points, line.routes.find((r) => r.id === next)!.over) !== points.set };
    }
    if (!ring) return { refused: 'The timetable never uses the other track here. Set the signals to Manual to use it.' };
    const rings = { ...line, routes: line.routes.filter((r) => this.rings.some(({ name }) => name === r.id)) },
      next = rings.routes.some((r) => r.id === ring.name) ? otherRoute(rings, ring.name, points) : undefined;
    if (!next) return { refused: 'Trains that share a loop stay on it. Set the signals to Manual to use it.' };
    this.earlier = ring;
    this.ring = this.rings.find((r) => r.name === next)!;
    this.lead();
    this.box.show();
    return { route: next, waits: !!this.earlier };
  }

  // ---- Places for a new train

  // Where a train is now, so that another one can begin there
  standOf(id: string): Stand | undefined {
    const post = this.posts.find((p) => p.id === id);
    if (!post) return;
    const { runner } = post,
      { run, s } = runner.lead(runner.facing),
      { on, route } = this.rails(run);
    return { on, front: route.path.slice(0, route.path.indexOf(run)).reduce((sum, r) => sum + r.length, 0) + s, facing: runner.facing };
  }
  // The rails as a new train would use them at this point of a line
  private rails(run: Run): { on: string; route: Route; facing: Way } {
    const { line } = this.project,
      party = this.lines.get(run)!,
      facing = (this.posts.find((p) => this.party(p) === party)?.runner.facing ??
        this.base.trains.find((t) => t.stand?.on === party)?.stand?.facing ?? 1) as Way;
    if (waits(party)) return { on: 'line:' + run.id, route: line.route('line:' + run.id), facing: 1 };
    if (party !== 'main') return { on: party, route: line.route(party), facing };
    const now = (this.ring ?? this.service?.drive.route)?.name,
      through = [...line.routes, ...line.circuits]
        .map(({ id }) => line.route(id))
        .filter((r) => r.path.includes(run))
        .sort((a, b) => Number(b.closed) - Number(a.closed) || Number(b.name === now) - Number(a.name === now));
    return { on: through[0].name, route: through[0], facing: 1 };
  }
  // Every place where the middle of a new train could be now, a few centimetres apart
  room(cars: readonly Vehicle[], allowed: (on: string) => boolean): Berth[] {
    const { box, project } = this,
      probe = box.add(cars.map((c) => catalog[c.model])),
      berths: Berth[] = [];
    for (const { runner } of this.posts) runner.look();
    for (const run of everyRun(project.line)) {
      const { on, route, facing } = this.rails(run);
      if (!allowed(on)) continue;
      const start = route.path.slice(0, route.path.indexOf(run)).reduce((sum, r) => sum + r.length, 0),
        n = Math.max(1, Math.round(run.length / 45));
      for (let i = 0; i < n; i++) {
        const s = ((i + 0.5) * run.length) / n,
          low = start + s - probe.size / 2,
          [least, most] = box.yard.room(route, probe.size);
        if (!route.closed && (low < least || low > most)) continue;
        probe.place(route, low, facing);
        if (!box.fits(probe)) continue;
        const front = probe.facing > 0 ? probe.low + probe.size : probe.low;
        berths.push({ run, s, at: box.scene(project.line.sample(run, s)), stand: { on, front, facing } });
      }
    }
    box.runners.splice(box.runners.indexOf(probe), 1);
    return berths;
  }
}
// Rails that no train passes by itself
const waits = (key: string) => /^(line|table):/.test(key);
export interface Berth {
  run: Run;
  s: number;
  at: Frame;
  stand: Stand;
}

const lowOf = ({ front, facing }: Place, { size }: Runner) => (facing > 0 ? front - size : front);
// How far the front of a train moves so that the cars that stay don't
function shift(before: readonly Vehicle[], after: readonly Vehicle[]) {
  const middle = (cars: readonly Vehicle[], i: number) => {
    const list = cars.map((c) => catalog[c.model]);
    return (offsets(list)[i] + list[0].length / 2) * mm;
  };
  const j = after.findIndex((c) => before.some((o) => o.id === c.id));
  if (j < 0) return 0;
  return middle(after, j) - middle(before, before.findIndex((o) => o.id === after[j].id));
}
// Where a train is on a loop, or the nearest place if it stands on another track beside it
function lowOn(ring: Route, runner: Runner, box: Dispatcher) {
  const low = along(ring, runner);
  if (low !== undefined) return low;
  const { x, z } = box.scene(runner.at(runner.low + runner.size / 2));
  let [best, near] = [0, Infinity],
    at = 0;
  for (const run of ring.path) {
    for (let s = 0; s < run.length; s += 40) {
      const p = box.scene(box.yard.track.sample(run, s)),
        d = Math.hypot(p.x - x, p.z - z);
      if (d < near) [best, near] = [at + s, d];
    }
    at += run.length;
  }
  return best - runner.size / 2;
}
// Where a train is on a route, if all of it stands on lines that the route runs through one after another
function along({ path, closed }: Route, { chain, low }: Runner) {
  const i = path.indexOf(chain[0].run);
  if (i < 0) return;
  for (const [k, { run }] of chain.entries()) if ((closed ? path[(i + k) % path.length] : path[i + k]) !== run) return;
  return path.slice(0, i).reduce((sum, run) => sum + run.length, 0) + low - chain[0].at;
}
