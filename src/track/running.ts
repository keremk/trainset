import { Movement, scale, track, length, board, railTop, type Frame } from '../railway/line.ts';
import { catalog } from '../railway/catalog.ts';
import { trainLength, type Vehicle } from '../railway/layout.ts';
import { Drive, mm } from './drive.ts';
import { table, routeNames, type RailPoint, type Route, type RouteId } from './plan.ts';

export const unit = scale / 1000;
export const centerX = (table.left + table.right) / 2,
  centerZ = (table.front + table.back) / 2,
  baseY = -5.4;
export const extent = {
  x: ((table.right - table.left) * unit) / 2,
  z: ((table.front - table.back) * unit) / 2,
};
export const world = (p: RailPoint): Frame & { y: number } => ({
  x: (p.x - centerX) * unit,
  z: (p.z - centerZ) * unit,
  y: p.y * unit + baseY,
  dx: Math.cos(p.yaw),
  dz: Math.sin(p.yaw),
  pitch: Math.atan(p.grade),
});
export const ovalTable = {
  left: centerX - mm * board.x,
  right: centerX + mm * board.x,
  back: centerZ - mm * board.z,
  front: centerZ + mm * board.z,
};
export const oval: Route = {
  name: 'station',
  closed: true,
  length: length * mm,
  path: [],
  at: (s) => {
    const p = track(s * unit);
    return {
      x: p.x * mm + centerX,
      z: p.z * mm + centerZ,
      y: 26,
      grade: 0,
      yaw: Math.atan2(p.dz, p.dx),
    };
  },
};
export function routeId(value: string | null): RouteId | undefined {
  return value && Object.hasOwn(routeNames, value) ? (value as RouteId) : undefined;
}
export function configure(drive: Drive, items: Vehicle[]) {
  drive.size = trainLength(items) * mm;
  if (!drive.route.closed && drive.front < drive.size + 5) drive.seek(0);
}
export function serviceSpeed(query: URLSearchParams, fallback: number) {
  const n = Number(query.get('speed'));
  return Number.isInteger(n) && n >= 1 && n <= 60 ? n : fallback;
}
export function setStart(drive: Drive, query: URLSearchParams) {
  const id = routeId(query.get('route'));
  if (id && !drive.single) {
    drive.select(id);
    drive.restart();
  }
  if (query.has('front') && Number.isFinite(Number(query.get('front')))) {
    drive.seek(Number(query.get('front')) / drive.route.length);
  }
  const pending = routeId(query.get('pending'));
  if (pending && !drive.single) drive.select(pending);
  if (query.has('reverse')) drive.direction = -1;
  if (query.has('still')) drive.playing = false;
}
export const halfEngine = (items: Vehicle[]) => catalog[items[0].model].length * 0.5;
export function trackHeight(drive: Drive) {
  return drive.single ? railTop - 26 * unit : baseY;
}

// The workshop uses metres and a locomotive centre. The track plan uses
// H0 millimetres and the leading buffer. Convert at their boundary.
export class MountainService extends Movement {
  readonly drive = new Drive();
  half: number;
  constructor(items: Vehicle[], query: URLSearchParams) {
    super();
    this.half = halfEngine(items);
    this.speed = serviceSpeed(query, 49);
    this.drive.front = 1518;
    this.drive.speed = (this.speed * mm) / 3.6;
    configure(this.drive, items);
    setStart(this.drive, query);
    this.direction = this.drive.direction;
    this.paused = !this.drive.playing;
    this.distance = this.drive.front * unit - this.half;
  }
  path = (s: number) => world(this.drive.route.at(s * mm));
  setTrain(items: Vehicle[]) {
    this.half = halfEngine(items);
    configure(this.drive, items);
    this.distance = this.drive.front * unit - this.half;
  }
  seek(s: number) {
    this.drive.seek(((s + this.half) * mm) / this.drive.route.length);
    this.distance = this.drive.front * unit - this.half;
  }
  approach() {
    this.drive.restart();
    this.direction = 1;
    this.distance = this.drive.front * unit - this.half;
  }
  advance(seconds: number) {
    if (this.paused) return;
    const d = this.drive;
    d.playing = true;
    if (this.direction !== d.direction) d.reverse();
    d.limit = (this.speed * mm) / 3.6;
    d.step(seconds);
    this.direction = d.direction;
    this.distance = d.front * unit - this.half;
  }
}
