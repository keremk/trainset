// The trains as Run knows them. The main train takes the routes of the timetable. Others keep to
// their loops. They all set off and stop together, each at its own speed.
import { mm } from '../track/drive.ts';
import { unit, type Route } from '../track/network.ts';
import { RouteService, halfEngine, topSpeed } from '../track/running.ts';
import type { Other } from '../vehicles/others.ts';
import type { Train } from '../vehicles/train.ts';
import { trainName, type Driver } from './driver.ts';
import { wrap, type Movement } from './line.ts';
import type { OpenProject } from './projects.ts';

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
  private motion: Movement;
  private service?: RouteService;
  private only: Route;
  constructor(project: OpenProject, motion: Movement, train: Train) {
    this.project = project;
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
    return !this.motion.paused;
  }
  set running(on) {
    this.motion.paused = !on;
  }
  get now() {
    if (this.motion.paused) return 0;
    return this.service ? (this.service.drive.speed / mm) * 3.6 : this.motion.speed;
  }
  get note() {
    return this.service?.drive.wait ? 'Reversing' : '';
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
  private other: Other;
  private motion: Movement;
  constructor(other: Other, motion: Movement, name?: string) {
    this.other = other;
    this.motion = motion;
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
    return !this.motion.paused;
  }
  set running(on) {
    this.motion.paused = !on;
  }
  get now() {
    return this.motion.paused ? 0 : this.other.speed;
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

export const timetable = (
  project: OpenProject,
  motion: Movement,
  train: Train,
  others: readonly Other[],
): Scheduled[] => [
  new MainTrain(project, motion, train),
  ...others.map((other, i) => new OtherTrain(other, motion, project.names?.[i + 1])),
];
