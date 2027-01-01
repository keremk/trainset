import { Movement, track as ovalAt, length, board, railTop, type Frame } from '../railway/line.ts';
import { catalog } from '../railway/catalog.ts';
import { trainLength, type Vehicle } from '../railway/layout.ts';
import type { PiecePlan, TrackPlan } from '../project/format.ts';
import { Drive, mm } from './drive.ts';
import { compile, unit, type RailPoint, type Route, type Run, type Track } from './network.ts';
import { network } from './plan.ts';
import { highCrossing } from './high-crossing.ts';

export { unit };
export const baseY = -5.4;
// Table millimetres to scene metres. The scene's origin is the middle of the table.
export const placed =
  ({ center }: Pick<Track, 'center'>) =>
  (p: RailPoint): Frame & { y: number } => ({
    x: (p.x - center.x) * unit,
    z: (p.z - center.z) * unit,
    y: p.y * unit + baseY,
    dx: Math.cos(p.yaw),
    dz: Math.sin(p.yaw),
    pitch: Math.atan(p.grade),
  });
// The same for High Crossing, for the landscape modelled around it.
export const { x: centerX, z: centerZ } = network.center;
export const { extent } = network;
export const world = placed(network);

// Falkenried's oval, drawn on the table millimetres of the other plans.
function drawnOval(plan: TrackPlan): Track {
  const center = network.center;
  const box = {
    left: center.x - mm * board.x,
    right: center.x + mm * board.x,
    back: center.z - mm * board.z,
    front: center.z + mm * board.z,
  };
  const at = (s: number): RailPoint => {
    const p = ovalAt(s * unit);
    return { x: p.x * mm + center.x, z: p.z * mm + center.z, y: 26, grade: 0, yaw: Math.atan2(p.dz, p.dx) };
  };
  const total = length * mm,
    share = total / 32;
  const run: Run = {
    id: 'loop',
    line: { id: 'loop', from: 'start', to: 'start', pieces: [], name: plan.title },
    parts: Array.from({ length: 32 }, (_, i) => ({
      id: 'loop-' + i,
      sku: 0,
      shape: [],
      start: at(share * i),
      s: (total * i) / 32,
      length: share,
    })),
    length: total,
    end: at(0),
  };
  const route: Route = { name: 'station', closed: true, length: total, path: [run], at };
  return {
    title: plan.title,
    summary: plan.summary,
    single: true,
    runs: [run],
    routes: [{ id: 'station', name: plan.title, over: ['loop'] }],
    circuits: [],
    route: () => route,
    sample: (_, s) => at(s),
    outline: [
      [box.left, box.back],
      [box.right, box.back],
      [box.right, box.front],
      [box.left, box.front],
    ],
    box,
    center,
    extent: board,
    bridges: [],
    turntables: [],
    // One loop has no points to wait for.
    shared: Infinity,
    approach: network.approach,
    anywhere: false,
    capacity: total,
    start: 1360,
  };
}
export const singleLoop: TrackPlan = {
  system: 'drawn',
  title: 'Single Loop',
  summary: 'Continuous loop',
};

const compiled = new WeakMap<TrackPlan, Track>([[highCrossing, network]]);
export function trackOf(plan: TrackPlan): Track {
  let track = compiled.get(plan);
  if (!track) {
    track = plan.system === 'drawn' ? drawnOval(plan) : compile(plan as PiecePlan);
    compiled.set(plan, track);
  }
  return track;
}
export const routeId = (track: Track, value: string | null) =>
  track.routes.length > 1 ? track.routes.find((r) => r.id === value)?.id : undefined;

export function configure(drive: Drive, items: Vehicle[]) {
  drive.size = trainLength(items) * mm;
  if (!drive.route.closed && drive.front < drive.size + 5) drive.seek(0);
}
// The end of the speed control. A fast train gets some room above its usual speed.
export const topSpeed = (usual: number) => (usual <= 50 ? 60 : Math.ceil((usual * 1.2) / 10) * 10);
export function serviceSpeed(query: URLSearchParams, fallback: number) {
  const n = Number(query.get('speed'));
  return Number.isInteger(n) && n >= 1 && n <= topSpeed(fallback) ? n : fallback;
}
export function setStart(drive: Drive, query: URLSearchParams) {
  const id = routeId(drive.track, query.get('route'));
  if (id) {
    drive.select(id);
    drive.restart();
  }
  if (query.has('front') && Number.isFinite(Number(query.get('front')))) {
    drive.seek(Number(query.get('front')) / drive.route.length);
  }
  const pending = routeId(drive.track, query.get('pending'));
  if (pending) drive.select(pending);
  if (query.has('reverse')) drive.direction = -1;
  if (query.has('still') || query.has('paused')) drive.playing = false;
}
export const halfEngine = (items: Vehicle[]) => catalog[items[0].model].length * 0.5;
export function trackHeight(drive: Drive) {
  return drive.single ? railTop - 26 * unit : baseY;
}

// The workshop uses metres and a locomotive centre. The track plan uses
// H0 millimetres and the leading buffer. Convert at their boundary.
export class RouteService extends Movement {
  readonly drive: Drive;
  half: number;
  private toScene: ReturnType<typeof placed>;
  constructor(items: Vehicle[], query: URLSearchParams, track: Track = network, speed = 49) {
    super();
    this.drive = new Drive(track);
    this.toScene = placed(track);
    this.half = halfEngine(items);
    this.speed = serviceSpeed(query, speed);
    this.drive.front = track.start;
    this.drive.speed = (this.speed * mm) / 3.6;
    configure(this.drive, items);
    setStart(this.drive, query);
    this.direction = this.drive.direction;
    this.paused = !this.drive.playing;
    this.distance = this.drive.front * unit - this.half;
  }
  path = (s: number) => this.toScene(this.drive.route.at(s * mm));
  setTrain(items: Vehicle[]) {
    this.half = halfEngine(items);
    configure(this.drive, items);
    this.distance = this.drive.front * unit - this.half;
  }
  // Put the front buffers on a route of the timetable.
  stand(route: Route, front: number) {
    const d = this.drive;
    d.route = route;
    d.pending = undefined;
    d.wait = 0;
    d.seek(front / route.length);
    this.distance = d.front * unit - this.half;
  }
  // At once where the routes still run together, otherwise when the train gets there
  choose(id: string) {
    this.drive.select(id);
    this.distance = this.drive.front * unit - this.half;
  }
  seek(s: number) {
    this.drive.seek(((s + this.half) * mm) / this.drive.route.length);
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
