// The trains as Run knows them. The main train takes the routes of the timetable. Others keep to
// their loops. Each has its own speed, and stops and sets off without the others.
import { mm } from '../track/drive.ts';
import { unit, type Route } from '../track/network.ts';
import { RouteService, halfEngine, topSpeed } from '../track/running.ts';
import type { Train } from '../vehicles/train.ts';
import { trainName, type Driver } from './driver.ts';
import { wrap, type Movement } from './line.ts';
import type { OpenProject } from './projects.ts';

// Everything on the table stands still in Build, and after "?still" until somebody starts a train.
export interface Table {
  still: boolean;
}
// A train on a loop of its own
export interface Other {
  train: Train;
  // Where the middle of its engine is along its loop, in scene metres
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
export interface Scheduled extends Driver {
  // The buffers of the engine on a route of the plan, in table millimetres, and which way they look
  readonly place: { route: Route; front: number; facing: 1 | -1 };
  // Move the train along its course.
  seek(distance: number): void;
}

class MainTrain implements Scheduled {
  readonly train: Train;
  readonly top: number;
  private project: OpenProject;
  private table: Table;
  private motion: Movement;
  private service?: RouteService;
  private only: Route;
  constructor(project: OpenProject, table: Table, motion: Movement, train: Train) {
    this.project = project;
    this.table = table;
    this.motion = motion;
    this.train = train;
    this.top = topSpeed(project.speed);
    this.service = motion instanceof RouteService ? motion : undefined;
    this.only = project.line.route(project.line.routes[0].id);
  }
  get name() {
    return trainName(this.train.items, this.project.names?.[0], this.project.service[0]);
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
  get running() {
    return !this.table.still && !this.motion.paused;
  }
  set running(on) {
    this.motion.paused = !on;
    if (on) this.table.still = false;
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
  }
}
class OtherTrain implements Scheduled {
  readonly train: Train;
  readonly name: string;
  readonly top: number;
  readonly note = '';
  private table: Table;
  private other: Other;
  constructor(table: Table, other: Other, name?: string) {
    this.table = table;
    this.other = other;
    this.train = other.train;
    this.name = trainName(other.train.items, name);
    this.top = topSpeed(Math.max(other.speed, 45));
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
  get running() {
    return !this.table.still && !this.other.paused;
  }
  set running(on) {
    this.other.paused = !on;
    if (on) this.table.still = false;
  }
  get now() {
    return this.running ? this.other.speed : 0;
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
  }
}

// A paused train stays where it is, but its steam still rises.
export function runOthers(others: readonly Other[], dt: number, time: number) {
  for (const o of others) {
    if (!o.paused) o.front = (o.front + (o.speed / 3.6) * o.direction * dt + o.length) % o.length;
    o.train.update(o.front, time, dt);
  }
}

export const timetable = (
  project: OpenProject,
  table: Table,
  motion: Movement,
  train: Train,
  others: readonly Other[],
): Scheduled[] => [
  new MainTrain(project, table, motion, train),
  ...others.map((other, i) => new OtherTrain(table, other, project.names?.[i + 1])),
];
