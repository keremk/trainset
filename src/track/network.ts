// Turn a track plan into geometry. The plan lists pieces and joints. Positions, gaps,
// heights and routes are worked out here, so a plan can never state them wrongly.
import type { Along, Line, PiecePlan, Ramp, Service, Step } from '../project/format.ts';
import { scale } from '../railway/line.ts';
import { curves, straights, turnouts, type Leg } from './parts.ts';

export type XY = { x: number; z: number; yaw: number };
export type RailPoint = XY & { y: number; grade: number };
type Shape = { length: number; curvature: number };
type Segment = { id: string; sku: number; shape: Shape[] };
export type Part = Segment & { start: XY; s: number; length: number };
export interface Run {
  id: string;
  line: Line;
  parts: Part[];
  length: number;
  end: XY;
}
export interface Route {
  name: string;
  closed: boolean;
  length: number;
  path: Run[];
  at: (s: number) => RailPoint;
}
// How far a line missed its joint, and the largest turn of a joint that closes it.
export interface Closure {
  x: number;
  z: number;
  gap: number;
  degrees: number;
}
export interface Box {
  left: number;
  right: number;
  back: number;
  front: number;
}
// What the board, the trains and the interface need to know about any track.
export interface Track {
  title: string;
  summary: string;
  // One endless loop drawn as a curve. It has no pieces, routes or slopes.
  single: boolean;
  runs: Run[];
  routes: readonly Service[];
  // Loops the main train never enters. Other trains can run there.
  circuits: readonly Service[];
  route: (id: string) => Route;
  sample: (run: Run, s: number) => RailPoint;
  outline: readonly (readonly [number, number])[];
  box: Box;
  center: { x: number; z: number };
  // Half the table's width and depth in scene metres.
  extent: { x: number; z: number };
  bridges: { run: Run; start: number; end: number; bays: number }[];
  // Trains change routes on the stretch that every route begins with.
  shared: number;
  approach: number;
  // The same stretch may also lie elsewhere on each route.
  anywhere: boolean;
  // The longest train, in millimetres.
  capacity: number;
  start: number;
}

// Scene metres in a table millimetre
export const unit = scale / 1000;
const rad = Math.PI / 180;
const arc = (r: number, degrees: number): Shape => ({
  length: Math.abs(degrees) * rad * r,
  curvature: Math.sign(degrees) / r,
});
function normal(code: number): Shape {
  const sku = Math.abs(code);
  if (sku in straights) return { length: straights[sku], curvature: 0 };
  if (!(sku in curves)) throw Error('Unknown track piece ' + sku);
  const [radius, degrees] = curves[sku];
  return arc(radius, degrees * Math.sign(code));
}
const leg = (part: Leg): Shape =>
  typeof part === 'number' ? { length: part, curvature: 0 } : arc(part[0], part[1]);

function segment(plan: PiecePlan, step: Step, id: string): Segment {
  if (typeof step === 'number') return { id, sku: Math.abs(step), shape: [normal(step)] };
  const turnout = plan.turnouts[step.at];
  if (!turnout) throw Error('Unknown turnout ' + step.at);
  const piece = turnouts[turnout.sku];
  if (!piece) throw Error('Unknown turnout piece ' + turnout.sku);
  const drawn = step.path === 'branch' && turnout.drawn;
  let shape = (drawn ? [drawn] : piece[step.path]).map(leg);
  // Travelling the other way, the last part comes first and right turns become left.
  if (step.back)
    shape = shape.reverse().map(({ length, curvature }) => ({
      length,
      curvature: curvature ? -curvature : 0,
    }));
  return { id: step.at, sku: turnout.sku, shape };
}
export function advance(p: XY, shape: Shape[], distance: number): XY {
  let { x, z, yaw } = p;
  for (const { length, curvature } of shape) {
    const d = Math.min(distance, length);
    if (curvature) {
      const end = yaw + curvature * d;
      x += (Math.sin(end) - Math.sin(yaw)) / curvature;
      z += (Math.cos(yaw) - Math.cos(end)) / curvature;
      yaw = end;
    } else {
      x += d * Math.cos(yaw);
      z += d * Math.sin(yaw);
    }
    distance -= d;
    if (distance <= 0) break;
  }
  return { x, z, yaw };
}
function lay(plan: PiecePlan, line: Line, start: XY, joints: number[] = []): Run {
  let cursor = start,
    distance = 0;
  const parts: Part[] = line.pieces.map((step, index) => {
    const item = segment(plan, step, line.id + '-' + index);
    const length = item.shape.reduce((s, shape) => s + shape.length, 0);
    const pose = { ...cursor, yaw: cursor.yaw + (joints[index] ?? 0) };
    const part = { ...item, start: pose, s: distance, length };
    cursor = advance(pose, item.shape, length);
    distance += length;
    return part;
  });
  return { id: line.id, line, parts, length: distance, end: cursor };
}

// Real joints have a little play. Close a small gap with small rotations of the
// rigid pieces, without changing radii or lengths. A rotation at a joint moves the
// endpoint perpendicular to the remaining chord. Center the levers so the
// corrections sum to zero (fixed final yaw).
function settle(plan: PiecePlan, line: Line, start: XY, goal: XY) {
  let run = lay(plan, line, start);
  const joints = run.parts.map(() => 0);
  for (let i = 0; i < 3; i++) {
    const starts = run.parts.slice(1).map((part) => part.start);
    const cx = starts.reduce((sum, p) => sum + p.x, 0) / starts.length;
    const cz = starts.reduce((sum, p) => sum + p.z, 0) / starts.length;
    let xx = 0,
      xz = 0,
      zz = 0;
    for (const p of starts) {
      xx += (p.z - cz) ** 2;
      xz += (p.z - cz) * (cx - p.x);
      zz += (cx - p.x) ** 2;
    }
    const det = xx * zz - xz * xz;
    // Too few joints to bend. The gap is far below a millimetre on such short lines.
    if (!(Math.abs(det) > 1)) break;
    const dx = goal.x - run.end.x,
      dz = goal.z - run.end.z;
    const a = (zz * dx - xz * dz) / det,
      b = (xx * dz - xz * dx) / det;
    starts.forEach((p, j) => {
      joints[j + 1] += a * (p.z - cz) + b * (cx - p.x);
    });
    run = lay(plan, line, start, joints);
  }
  return { run, degrees: Math.max(...joints.map(Math.abs)) / rad };
}
const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function along(run: Pick<Run, 'length' | 'parts'>, at: Along) {
  if (typeof at !== 'number') {
    if (at.piece === run.parts.length) return run.length;
    if (!run.parts[at.piece]) throw Error('No piece ' + at.piece + ' on this line');
    return run.parts[at.piece].s;
  }
  return at < 0 ? run.length + at : at;
}
// Each ramp starts and ends level, with linear changes in slope through the transitions.
function slope(s: number, start: number, end: number, from: number, to: number, ease: number) {
  const d = s - start,
    len = end - start,
    g = (to - from) / (len - ease);
  if (d <= 0) return { y: from, grade: 0 };
  if (d >= len) return { y: to, grade: 0 };
  if (d < ease) return { y: from + (g * d * d) / (2 * ease), grade: (g * d) / ease };
  if (len - d < ease)
    return { y: to - (g * (len - d) ** 2) / (2 * ease), grade: (g * (len - d)) / ease };
  return { y: from + g * (d - ease / 2), grade: g };
}
export function boxOf(outline: Track['outline']): Box {
  const x = outline.map((p) => p[0]),
    z = outline.map((p) => p[1]);
  return { left: Math.min(...x), right: Math.max(...x), back: Math.min(...z), front: Math.max(...z) };
}

// The first line to reach a joint places it. A later one has to meet it. Anything up to
// "play" millimetres closes with the joints. More than that is an open track.
export const play = 6;
export function compile(plan: PiecePlan) {
  const ports: Record<string, XY> = {};
  for (const [id, [x, z, degrees]] of Object.entries(plan.joints)) ports[id] = { x, z, yaw: degrees * rad };
  const closures: Record<string, Closure> = {};
  const byId: Record<string, Run> = {};
  for (const line of plan.lines) {
    const origin = ports[line.from];
    if (!origin) throw Error('Missing start for ' + line.id);
    let run = lay(plan, line, origin);
    const goal = ports[line.to];
    if (goal) {
      const x = goal.x - run.end.x,
        z = goal.z - run.end.z,
        gap = Math.hypot(x, z);
      if (gap > play || turn(run.end.yaw, goal.yaw) > 1e-6) throw Error('Open join at ' + line.id);
      if (gap > 0.001) {
        const closed = settle(plan, line, origin, goal);
        run = closed.run;
        closures[line.id] = { x, z, gap, degrees: closed.degrees };
      }
    }
    ports[line.to] ??= run.end;
    byId[line.id] = run;
  }
  const runs = Object.values(byId);

  const ramps = new Map(
    runs.map((run) => [
      run,
      (run.line.ramps ?? []).map((ramp: Ramp) => ({
        start: along(run, ramp.from),
        end: along(run, ramp.to),
        rise: ramp.rise,
        ease: ramp.ease,
      })),
    ]),
  );
  function profile(run: Run, s: number) {
    const list = ramps.get(run)!;
    const ramp = list.find((r) => s < r.end) ?? list.at(-1);
    if (!ramp) return { y: run.line.level ?? plan.level, grade: 0 };
    return slope(s, ramp.start, ramp.end, ramp.rise[0], ramp.rise[1], ramp.ease);
  }
  function sample(run: Run, distance: number): RailPoint {
    const s = Math.min(run.length, Math.max(0, distance));
    let index = 0;
    while (run.parts[index + 1]?.s <= s) index++;
    const part = run.parts[index];
    return { ...advance(part.start, part.shape, s - part.s), ...profile(run, s) };
  }
  function route(id: string): Route {
    const service =
      [...plan.routes, ...(plan.circuits ?? [])].find((r) => r.id === id) ??
      // A single line, for a train that stands where no route goes
      (id.startsWith('line:') && Object.hasOwn(byId, id.slice(5)) ? { over: [id.slice(5)] } : undefined);
    if (!service) throw Error('Unknown route ' + id);
    const path = service.over.map((line) => byId[line]);
    const length = path.reduce((s, run) => s + run.length, 0);
    const closed = path.at(-1)!.line.to === path[0].line.from;
    function at(s: number) {
      if (closed) s = ((s % length) + length) % length;
      else s = Math.min(length, Math.max(0, s));
      for (const run of path) {
        if (s <= run.length) return sample(run, s);
        s -= run.length;
      }
      return sample(path.at(-1)!, path.at(-1)!.length);
    }
    return { path, name: id, length, closed, at };
  }

  const box = boxOf(plan.outline);
  // Add up the lines that all routes begin with.
  let shared = 0;
  const first = plan.routes[0].over;
  for (let i = 0; i < first.length && plan.routes.every((r) => r.over[i] === first[i]); i++)
    shared += byId[first[i]].length;
  // One loop has no points to wait for. Its train needs a gap to its own tail.
  const main = route(plan.routes[0].id),
    loop = plan.routes.length === 1 && main.closed,
    anywhere = plan.switching === 'anywhere';
  let approach = loop ? plan.start : shared - 520,
    capacity = loop ? shared * 0.8 : approach - 5;
  if (anywhere) {
    // The longest stretch that every route uses
    let s = 0,
      best = { from: 0, length: 0 },
      now = { from: 0, length: 0 };
    for (const run of main.path) {
      if (plan.routes.every((r) => r.over.includes(run.id))) now.length += run.length;
      else now = { from: s + run.length, length: 0 };
      if (now.length > best.length) best = { ...now };
      s += run.length;
    }
    if (plan.routes.length === 1) capacity = main.length * (main.closed ? 0.8 : 0.6);
    else capacity = best.length - 60;
    approach = best.from + Math.max(best.length * 0.6, best.length - 520);
  }
  const track: Track = {
    title: plan.title,
    summary: plan.summary,
    single: false,
    runs,
    routes: plan.routes,
    circuits: plan.circuits ?? [],
    route,
    sample,
    outline: plan.outline,
    box,
    center: { x: (box.left + box.right) / 2, z: (box.front + box.back) / 2 },
    extent: { x: ((box.right - box.left) * unit) / 2, z: ((box.front - box.back) * unit) / 2 },
    bridges: (plan.bridges ?? []).map(({ line, from, to, bays }) => ({
      run: byId[line],
      start: along(byId[line], from),
      end: along(byId[line], to),
      bays,
    })),
    shared: loop ? Infinity : shared,
    approach,
    anywhere,
    capacity,
    start: plan.start,
  };
  return { ...track, byId, ports, closures, profile };
}
export type Network = ReturnType<typeof compile>;

// Every piece on the table, with a turnout counted once however many lines use it.
export function countPieces(runs: readonly Run[]) {
  const items = new Map<string, number>();
  for (const run of runs) for (const part of run.parts) items.set(part.id, part.sku);
  const counts: Record<number, number> = {};
  for (const sku of items.values()) counts[sku] = (counts[sku] ?? 0) + 1;
  return { counts, total: items.size };
}
export function steepestGrade(network: Network) {
  let max = 0;
  for (const run of network.runs)
    for (let s = 0; s <= run.length; s += 5) max = Math.max(max, Math.abs(network.profile(run, s).grade));
  return max;
}
// Closed loops that no route of the main train touches. Each can have a train of its own.
export const separateLoops = (track: Pick<Track, 'circuits' | 'routes'>) =>
  track.circuits.filter((loop) => !track.routes.some((r) => r.over.some((id) => loop.over.includes(id))));
