// Independent planning exercise. Horizontal distances, rail levels and table
// coordinates are in H0 millimetres. Positive z points towards the front.
// See docs/plans/high-crossing.md for sources, assumptions and unresolved fit.
const rad = Math.PI / 180;
const quarter = Math.PI / 2;
const straights: Record<number, number> = {
  24064: 64.3,
  24071: 70.8,
  24077: 77.5,
  24094: 94.2,
  24172: 171.7,
  24188: 188.3,
  24236: 236.1,
  24360: 360,
  24977: 77.5,
};
const curves: Record<number, [number, number]> = {
  24107: [360, 7.5],
  24115: [360, 15],
  24130: [360, 30],
  24207: [437.5, 7.5],
  24215: [437.5, 15],
  24230: [437.5, 30],
};

// A switch has one physical identity and multiple traversals. Paths face
// east at the west junction and south at the east one. Each can be reversed.
// The two extra station points use the 360 × 77.5 mm crossover pattern.
// Its endpoints are specified as a pair. The ideal drawing arc differs
// slightly from the individual catalog numbers (see the fit notes).
const crossoverAngle = (2 * Math.atan(77.5 / 360)) / rad;
const crossoverRadius = (360 ** 2 + 77.5 ** 2) / (4 * 77.5);
const switches = {
  west: { sku: 24672, through: [-24130, 24077], branch: [-24130] },
  east: { sku: 24672, through: [24130], branch: [24077, 24130] },
  yard: { sku: 24612, through: [188.3], branch: [24.3] },
  fan: { sku: 24611, through: [188.3], branch: [-24.3] },
  xEast: { sku: 24611, through: [188.3], branch: [-crossoverAngle] },
  xWest: { sku: 24611, through: [188.3], branch: [crossoverAngle] },
};
type Junction = keyof typeof switches;
type Port = Junction | 'innerExit' | 'outerEntry';
type NodeId = Port | 'shortStop' | 'highStop';
type Step = number | { at: Junction; path: 'through' | 'branch' };
const through = (at: Junction): Step => ({ at, path: 'through' });
const branch = (at: Junction): Step => ({ at, path: 'branch' });
type Link = { from: Port; to: NodeId; pieces: Step[] };

// Positive curve numbers turn right, negative turn left. A line crossing
// another in the overhead view never makes a connection by itself.
export const links = {
  pass: {
    from: 'west',
    to: 'east',
    pieces: [
      -24115, -24130, -24130, 24130, 24130, 24115, 24188, 24094, 24071, 24071, 24188, -24130, -24130,
      -24130, 24064, -24130, -24130, -24130, -24115, -24107, 24172, 24071, 24077, 24172, 24236, 24236,
      24236, 24130, 24130, 24130, 24130, 24130, 24130, 24130, 24130, 24115, -24130, -24130, -24115,
      -24107, 24064, 24236, 24064, 24130, 24130, 24130, 24130,
    ],
  },
  arrival: {
    from: 'east',
    to: 'yard',
    pieces: [through('east'), 24130, 24130],
  },
  station: { from: 'yard', to: 'xEast', pieces: [through('yard'), 24077, 24188] },
  bypass: {
    from: 'east',
    to: 'outerEntry',
    pieces: [branch('east'), 24130, 24130, 24077, 24188, 24188],
  },
  inner: { from: 'xEast', to: 'innerExit', pieces: [through('xEast'), 24172] },
  outer: { from: 'outerEntry', to: 'xWest', pieces: [24172, through('xWest')] },
  transfer: { from: 'xEast', to: 'xWest', pieces: [branch('xEast'), branch('xWest')] },
  innerBend: {
    from: 'innerExit',
    to: 'west',
    pieces: [24360, -24207, -24230, -24230, -24215, -24207, -24130, -24130, through('west')],
  },
  outerBend: {
    from: 'xWest',
    to: 'west',
    pieces: [24360, -24107, -24130, -24130, -24115, -24107, -24130, -24130, branch('west')],
  },
  throat: { from: 'yard', to: 'fan', pieces: [branch('yard')] },
  short: { from: 'fan', to: 'shortStop', pieces: [branch('fan'), 24188, 24188, 24977] },
  high: {
    from: 'fan',
    to: 'highStop',
    pieces: [through('fan'), 24236, 24236, 24188, 24077, 24977],
  },
} satisfies Record<string, Link>;
export type LinkId = keyof typeof links;
export const routeNames = {
  station: 'Station line',
  bypass: 'Passing loop',
  transfer: 'Crossover',
  high: 'High siding',
  short: 'Short siding',
};
export type RouteId = keyof typeof routeNames;
const trips: Record<RouteId, LinkId[]> = {
  station: ['pass', 'arrival', 'station', 'inner', 'innerBend'],
  bypass: ['pass', 'bypass', 'outer', 'outerBend'],
  transfer: ['pass', 'arrival', 'station', 'transfer', 'outerBend'],
  high: ['pass', 'arrival', 'throat', 'high'],
  short: ['pass', 'arrival', 'throat', 'short'],
};
export const table = { left: -485, right: 1715, back: -1565, front: 45, elbow: 515, inset: -405 };
export const levels = { low: 34, middle: 66, west: 98, high: 130 };

type XY = { x: number; z: number; yaw: number };
export type RailPoint = XY & { y: number; grade: number };
type Shape = { length: number; curvature: number };
type Segment = { id: string; sku: number; shape: Shape[] };
export type Part = Segment & { start: XY; s: number; length: number };
const arc = (r: number, degrees: number): Shape => ({
  length: Math.abs(degrees) * rad * r,
  curvature: Math.sign(degrees) / r,
});
function normal(code: number): Shape {
  const num = Math.abs(code);
  if (num in straights) return { length: straights[num], curvature: 0 };
  const [radius, degrees] = curves[num];
  return arc(radius, degrees * Math.sign(code));
}
function segment(step: Step, id: string): Segment {
  if (typeof step === 'number') return { id, sku: Math.abs(step), shape: [normal(step)] };
  const def = switches[step.at];
  const shape = def[step.path].map((n) => {
    if (def.sku === 24672) return normal(n);
    const r = step.at === 'xEast' || step.at === 'xWest' ? crossoverRadius : 437.5;
    return step.path === 'through' ? { length: n, curvature: 0 } : arc(r, n);
  });
  return { id: step.at, sku: def.sku, shape };
}
function advance(p: XY, shape: Shape[], distance: number): XY {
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

function build(id: LinkId, start: XY, joints: number[] = []) {
  let cursor = start,
    distance = 0;
  const parts: Part[] = links[id].pieces.map((step, index) => {
    const item = segment(step, id + '-' + index);
    const length = item.shape.reduce((s, shape) => s + shape.length, 0);
    const pose = { ...cursor, yaw: cursor.yaw + (joints[index] ?? 0) };
    const part = { ...item, start: pose, s: distance, length };
    cursor = advance(pose, item.shape, length);
    distance += length;
    return part;
  });
  return { id, parts, length: distance, end: cursor };
}
export type Run = ReturnType<typeof build>;
const west = { x: 0, z: 0, yaw: 0 };
const east = { x: 1534.1, z: -1157.5, yaw: quarter };
const raw = build('pass', west);
export const closure = {
  x: east.x - raw.end.x,
  z: east.z - raw.end.z,
  gap: Math.hypot(east.x - raw.end.x, east.z - raw.end.z),
};

// Preview only. The nominal drawing misses its target. Small rotations of
// the rigid pieces close the display path without changing radii or lengths.
// A rotation at a joint moves the endpoint perpendicular to the remaining
// chord. Center the levers so the corrections sum to zero (fixed final yaw).
function previewPass() {
  let run = raw;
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
    const dx = east.x - run.end.x,
      dz = east.z - run.end.z;
    const a = (zz * dx - xz * dz) / det,
      b = (xx * dz - xz * dx) / det;
    starts.forEach((p, j) => {
      joints[j + 1] += a * (p.z - cz) + b * (cx - p.x);
    });
    run = build('pass', west, joints);
  }
  return { run, maxDegrees: Math.max(...joints.map(Math.abs)) / rad };
}
const preview = previewPass();
export const previewYaw = preview.maxDegrees;
// Build each branch from the port it shares with the previous run. A second
// path to a placed port has to meet it in position and direction.
function connected() {
  const out = {} as Record<LinkId, Run>;
  const ports: Partial<Record<NodeId, XY>> = { west, east };
  for (const id of Object.keys(links) as LinkId[]) {
    const { from, to } = links[id];
    const origin = ports[from];
    if (!origin) throw Error('Missing start for ' + id);
    const run = id === 'pass' ? preview.run : build(id, origin);
    const goal = ports[to];
    if (
      goal &&
      (Math.hypot(run.end.x - goal.x, run.end.z - goal.z) > 0.001 ||
        Math.abs(run.end.yaw - goal.yaw) > 1e-6)
    )
      throw Error('Open join at ' + id);
    ports[to] = run.end;
    out[id] = run;
  }
  return out;
}
export const runs = connected();

export function inventory(reference = false) {
  const items = new Map<string, number>();
  for (const run of Object.values(runs)) {
    if (reference && ['inner', 'outer', 'transfer'].includes(run.id)) {
      if (run.id !== 'transfer') items.set(run.id, 24360);
      continue;
    }
    for (const part of run.parts) items.set(part.id, part.sku);
  }
  const counts: Record<number, number> = {};
  for (const sku of items.values()) counts[sku] = (counts[sku] ?? 0) + 1;
  return { counts, total: items.size };
}

// Elevation proposal, independent of the catalog plan. Each ramp starts and
// ends level, with linear changes in slope through the transition lengths.
export const bridge = { start: runs.pass.parts[6].s, end: runs.pass.parts[11].s };
function ramp(s: number, start: number, end: number, from: number, to: number, ease: number) {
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
export function profile(run: Run, s: number) {
  const { low, high, west, middle } = levels;
  if (run.id === 'pass') {
    if (s < bridge.start) return ramp(s, 0, bridge.start, west, middle, 140);
    if (s < 4100) return ramp(s, bridge.end, 2490, middle, low, 130);
    return ramp(s, 4460, 7280, low, high, 180);
  }
  if (run.id === 'innerBend' || run.id === 'outerBend')
    return ramp(s, run.length - 1200, run.length - 280, high, west, 120);
  return { y: high, grade: 0 };
}
export function steepestGrade() {
  let max = 0;
  for (const run of Object.values(runs)) {
    for (let s = 0; s <= run.length; s += 5) max = Math.max(max, Math.abs(profile(run, s).grade));
  }
  return max;
}
export function onLink(run: Run, distance: number): RailPoint {
  const s = Math.min(run.length, Math.max(0, distance));
  let index = 0;
  while (run.parts[index + 1]?.s <= s) index++;
  const part = run.parts[index];
  return { ...advance(part.start, part.shape, s - part.s), ...profile(run, s) };
}

export function makeRoute(name: RouteId) {
  const path = trips[name].map((id) => runs[id]);
  const length = path.reduce((s, link) => s + link.length, 0);
  const closed = links[path[path.length - 1].id].to === 'west';
  function at(s: number) {
    if (closed) s = ((s % length) + length) % length;
    else s = Math.min(length, Math.max(0, s));
    for (const link of path) {
      if (s <= link.length) return onLink(link, s);
      s -= link.length;
    }
    return onLink(path.at(-1)!, path.at(-1)!.length);
  }
  return { path, name, length, closed, at };
}
export type Route = ReturnType<typeof makeRoute>;
