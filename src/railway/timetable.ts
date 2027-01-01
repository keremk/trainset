// The trains while the signals are on Automatic. One train alone takes the routes of the timetable, or goes round
// its own loop. Trains that share rails obey the signals. Each has its own speed, and stops and
// sets off without the others.
import { mm } from '../track/drive.ts';
import { unit, type Route } from '../track/network.ts';
import { RouteService, halfEngine, placed, topSpeed } from '../track/running.ts';
import type { Dispatcher, Runner } from '../play/dispatcher.ts';
import { reversedRoute, type Way } from '../play/yard.ts';
import type { Train } from '../vehicles/train.ts';
import type { Driver } from './driver.ts';
import { wrap, type Movement } from './line.ts';
import type { OpenProject } from './projects.ts';

// Everything on the table stands still in Build, and after "?still" until somebody starts a train.
export interface Table {
  still: boolean;
}
// A train on a loop of its own
export interface Other {
  train: Train;
  // Where the middle of its first vehicle is along its loop, in scene metres
  front: number;
  length: number;
  speed: number;
  direction: number;
  paused: boolean;
  // The loop as this train travels it, and as the plan draws it
  route: Route;
  plan: Route;
  backwards: boolean;
}
// The front buffers on a route of the plan, in table millimetres, and which way they look
export interface Place {
  route: Route;
  front: number;
  facing: Way;
}
export interface Scheduled extends Driver {
  readonly place: Place;
  // Whether somebody stopped this train. It can also stand because the whole table does.
  paused: boolean;
  // Move the train along its course. It stays where it is if another one stands there, and says false.
  seek(distance: number): boolean;
}

abstract class Timed implements Scheduled {
  readonly train: Train;
  readonly top: number;
  // Trains get new names when others come and go.
  name: string;
  abstract speed: number;
  abstract direction: number;
  abstract paused: boolean;
  abstract readonly distance: number;
  abstract readonly place: Place;
  abstract readonly course: { route: Route; distance: number };
  protected table: Table;
  constructor(table: Table, train: Train, name: string, top: number) {
    this.table = table;
    this.train = train;
    this.name = name;
    this.top = top;
  }
  get running() {
    return !this.table.still && !this.paused;
  }
  set running(on) {
    this.paused = !on;
    if (on) this.table.still = false;
  }
  get now() {
    return this.running ? this.speed : 0;
  }
  get note(): string {
    return '';
  }
  abstract seek(distance: number): boolean;
}

export class MainTrain extends Timed {
  private motion: Movement;
  private service?: RouteService;
  private only: Route;
  constructor(table: Table, motion: Movement, only: Route, train: Train, name: string, usual: number) {
    super(table, train, name, topSpeed(usual));
    this.motion = motion;
    this.service = motion instanceof RouteService ? motion : undefined;
    this.only = only;
  }
  get speed() {
    return this.motion.speed;
  }
  set speed(value) {
    this.motion.speed = value;
  }
  get direction() {
    return this.motion.direction;
  }
  set direction(value) {
    this.motion.direction = value;
  }
  get paused() {
    return this.motion.paused;
  }
  set paused(on) {
    this.motion.paused = on;
  }
  get now() {
    if (!this.running) return 0;
    return this.service ? (this.service.drive.speed / mm) * 3.6 : this.motion.speed;
  }
  get note() {
    return this.running && this.service?.drive.wait ? 'Reversing' : '';
  }
  get distance() {
    return this.motion.distance;
  }
  private get route() {
    return this.service?.drive.route ?? this.only;
  }
  get course() {
    return { route: this.route, distance: this.motion.distance };
  }
  get place() {
    const { service, motion, train, route } = this,
      front = service ? service.drive.front : wrap(motion.distance + halfEngine(train.items)) * mm;
    return { route, front, facing: 1 as const };
  }
  seek(distance: number) {
    if (this.service) this.service.seek(distance);
    else this.motion.distance = distance;
    return true;
  }
}

export class LoopTrain extends Timed {
  readonly other: Other;
  constructor(table: Table, other: Other, name: string) {
    super(table, other.train, name, topSpeed(Math.max(other.speed, 45)));
    this.other = other;
  }
  get speed() {
    return this.other.speed;
  }
  set speed(value) {
    this.other.speed = value;
  }
  get direction() {
    return this.other.direction;
  }
  set direction(value) {
    this.other.direction = value;
  }
  get paused() {
    return this.other.paused;
  }
  set paused(on) {
    this.other.paused = on;
  }
  get distance() {
    return this.other.front;
  }
  get course() {
    return { route: this.other.route, distance: this.other.front };
  }
  get place() {
    const { front: middle, plan, backwards } = this.other,
      front = (middle + halfEngine(this.train.items)) / unit;
    return backwards
      ? { route: plan, front: plan.length - front, facing: -1 as const }
      : { route: plan, front, facing: 1 as const };
  }
  seek(distance: number) {
    const { length } = this.other;
    this.other.front = ((distance % length) + length) % length;
    return true;
  }
}

// Where a train is on the rails that lie ahead of it and behind it now
export function placeOf(box: Dispatcher, runner: Runner): Place {
  const { route, distance } = box.courseOf(runner),
    middle = distance / unit,
    half = runner.half * mm;
  // The course runs the way that the train looks. A place is on the plan.
  return runner.facing > 0
    ? { route, front: middle + half, facing: 1 }
    : { route: box.yard.route(box.leading(runner)), front: route.length - middle - half, facing: -1 };
}

// A train that shares rails with others. The signal box moves it.
export class SharedTrain extends Timed {
  readonly runner: Runner;
  speed: number;
  paused = false;
  protected box: Dispatcher;
  constructor(table: Table, box: Dispatcher, runner: Runner, train: Train, name: string, usual: number) {
    super(table, train, name, topSpeed(Math.max(usual, 45)));
    this.box = box;
    this.runner = runner;
    this.speed = usual;
  }
  get direction(): number {
    return this.runner.gear;
  }
  // Trains on one loop go the same way round, or they would meet head-on.
  set direction(value) {
    const way = (value < 0 ? -this.runner.facing : this.runner.facing) as Way;
    for (const o of this.box.runners) if (o.party === this.runner.party && !o.passes) o.gear = (way * o.facing) as Way;
  }
  get together(): boolean {
    return this.box.runners.some((o) => o !== this.runner && !o.passes && o.party === this.runner.party);
  }
  get now() {
    return this.running ? this.runner.kmh : 0;
  }
  get note(): string {
    if (!this.running) return '';
    const { state, shuttle } = this.runner;
    if (state === 'signal') return 'Red signal';
    if (state === 'waiting' || state === 'buffers') return shuttle ? 'Reversing' : 'Track taken';
    return '';
  }
  get distance() {
    return this.runner.distance;
  }
  get course() {
    return this.box.courseOf(this.runner);
  }
  get place() {
    return placeOf(this.box, this.runner);
  }
  seek(distance: number) {
    const { runner, box } = this,
      { route, front, facing } = this.place,
      moved = (distance - this.course.distance) / unit,
      { low, chain } = runner,
      to = front + (facing > 0 ? moved - runner.size : -moved);
    // A track with an end has no place beyond it.
    if (!route.closed && (to < 0 || to + runner.size > route.length)) return false;
    runner.place(route, to, facing);
    const free = box.fits(runner);
    if (!free) Object.assign(runner, { low, chain });
    runner.speed = 0;
    runner.granted = runner.sight = false;
    runner.cleared.clear();
    runner.look();
    return free;
  }
}

// A train that stays where it is: without an engine, or on a siding that the timetable never uses.
export class ParkedTrain extends SharedTrain {
  readonly parked: string;
  private why: string;
  constructor(table: Table, box: Dispatcher, runner: Runner, train: Train, name: string, usual: number, parked: string) {
    super(table, box, runner, train, name, usual);
    this.why = train.lead < 0 ? 'No engine' : 'Parked';
    this.parked = parked;
  }
  get running() {
    return false;
  }
  set running(_on) {}
  get direction() {
    return 1;
  }
  set direction(_way) {}
  get now() {
    return 0;
  }
  get note() {
    return this.why;
  }
  get together() {
    return false;
  }
  seek() {
    return false;
  }
}

// Let a train go round a loop that it has for itself. The front buffers begin at a place on the plan.
export function lap(
  project: Pick<OpenProject, 'line'>,
  train: Train,
  id: string,
  { front, facing }: { front: number; facing: number },
  speed: number,
): Other {
  const plan = project.line.route(id),
    length = plan.length * unit,
    backwards = facing < 0,
    route = backwards ? reversedRoute(plan) : plan,
    world = placed(project.line),
    round = (s: number, all: number) => ((s % all) + all) % all;
  train.path = (s) => world(route.at(round(s * mm, route.length)));
  return {
    train,
    front: round((backwards ? plan.length - front : front) * unit - halfEngine(train.items), length),
    length,
    speed,
    direction: 1,
    paused: false,
    route,
    plan,
    backwards,
  };
}

// A paused train stays where it is, but its steam still rises.
export function runOthers(others: readonly Other[], dt: number, time: number) {
  for (const o of others) {
    if (!o.paused) o.front = (o.front + (o.speed / 3.6) * o.direction * dt + o.length) % o.length;
    o.train.update(o.front, time, dt);
  }
}
