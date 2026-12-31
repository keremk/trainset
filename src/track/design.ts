// From a simple design to a complete track plan. A design says where tracks run, what lies
// beside what and which track passes over which. This works out every piece, joint, slope and
// route, and says plainly what does not fit.
import type { Along, Line, PiecePlan, Ramp, Service, Step } from '../project/format.ts';
import { bend, budget, Exhausted, fit, lengthsNear, settle, spacing, type Point, type Pose, type Solution } from './fit.ts';
import { advance, compile, steepestGrade, type Network, type XY } from './network.ts';
import { curves, straights, turntable } from './parts.ts';

// ---- What a design tool sends. Millimetres on the table: x to the right, z to the front.
export type Side = 'inside' | 'outside' | 'left' | 'right';
export type TrackDesign = { id: string; name?: string } & (
  | { kind: 'loop'; points: readonly Point[] }
  // From buffer stop to buffer stop
  | { kind: 'line'; points: readonly Point[] }
  // A second track all the way round
  | { kind: 'parallel'; beside: string; side: Side }
  // Leaves a track and rejoins it further on. "until" lets it follow a bend.
  | { kind: 'siding'; beside: string; side: Side; near: Point; until?: Point; length?: number }
  // Leaves a track and ends at a buffer stop
  | { kind: 'spur'; from: string; near: Point; side?: Side; length?: number; points?: readonly Point[] }
  // Leaves one track and joins another
  | { kind: 'link'; from: string; near: Point; to: string; end: Point; points?: readonly Point[] }
);
export interface Design {
  title: string;
  summary?: string;
  // The size of the table, or its exact outline. Margins are land that scenery needs between
  // the outermost track and the table's edge.
  board?: { width?: number; depth?: number; outline?: readonly Point[]; margins?: Partial<Record<Rim, number>> };
  curves?: 'any' | 'medium' | 'wide';
  tracks: readonly TrackDesign[];
  crossovers?: readonly { from: string; to: string; near: Point; both?: boolean }[];
  // Which track is on top where two cross. On one track, whether its first or second pass is.
  crossings?: readonly { near: Point; over: string }[];
  // Level, straight stretches that scenery needs
  places?: readonly {
    id: string;
    name?: string;
    kind: 'station' | 'bridge';
    track: string;
    near: Point;
    length?: number;
  }[];
  // Rail height above the lowest track
  heights?: readonly { track: string; near: Point; height: number }[];
  turntables?: readonly TurntableDesign[];
}
export interface TurntableDesign {
  id: string;
  name?: string;
  // The spur that leads to it. Its last point is the middle of the turntable.
  track: string;
  // Groups of tracks that fan out from the bridge, such as the stalls of a roundhouse
  fans: readonly {
    // "stall" makes the tracks "stall 2", "stall 3" and so on, by their number on the dial.
    id: string;
    name?: string;
    tracks: number;
    // The middle of the group points here.
    towards: Point;
    // From the pit to the buffer stop
    length?: number;
    // Steps of 12 degrees from one track to the next
    apart?: number;
  }[];
}
type Rim = 'left' | 'right' | 'back' | 'front';
export interface Finding {
  level: 'error' | 'warning' | 'note';
  text: string;
  at?: Point;
}
export interface Spot {
  id: string;
  name: string;
  kind: 'station' | 'bridge';
  track: string;
  // Middle, direction in degrees and length in millimetres
  x: number;
  z: number;
  height: number;
  degrees: number;
  length: number;
}
export interface Result {
  plan?: PiecePlan;
  network?: Network;
  findings: Finding[];
  places: Spot[];
  crossings: { x: number; z: number; over: string; under: string; clear: number }[];
}
export class DesignError extends Error {
  readonly at?: Point;
  // A link that may work the other way round
  readonly link?: string;
  constructor(message: string, at?: Point, link?: string) {
    super(message);
    this.at = at;
    this.link = link;
  }
}

const rad = Math.PI / 180;
// Rail height of the lowest track above the table
export const ground = 34;
// The deck, ties and ballast below the rail
export const deck = 18;
// NEM 102: 57 mm clear above the rail for H0, 65 mm below overhead wires.
export const clearHeight = 57;
export const wireHeight = 65;
// What the app aims for where one track passes over another. Lower ones only save a steep ramp.
const rises = [96, 84, 77];
// Our own limits. We found no official figure for C Track.
export const steep = 3.5;
export const tooSteep = 5;
// Centre of a track to the edge of the table
const edge = 60;
// Nothing on a table lies further away than this.
const reach = 20_000;
// Combinations that one design may try. Rich designs use up to six million.
const patience = 10e6;
// How many the last design used
export const spent = () => patience - budget.left;
const rim = ({ board }: Design, side: Rim, least = edge) => Math.max(least, Math.min(900, board?.margins?.[side] ?? least));
// From the middle of a turntable to the end of the rails that lead to it
const hubReach = turntable.deck / 2 + straights[turntable.connection];
// Room for an engine as long as the bridge between the pit and the last points before it
const waitingRoom = 640;
const leftHand = 24611,
  rightHand = 24612;

type Op =
  | { add: Step }
  // Points facing the train. The straight path goes on.
  | { split: string }
  // Points that bring another track in
  | { join: string }
  // Begins at the branch of a turnout, or ends there
  | { open: string }
  | { close: string };
interface Atom {
  // One piece of the base track: a straight length, or a signed curve
  length: number;
  curve?: number;
  flat?: boolean;
  ops: Map<string, Op[]>;
  spots?: { id: string; part: 'start' | 'end' }[];
}
type Kind = 'siding' | 'stub' | 'cross' | 'place' | 'leave' | 'arrive' | 'open' | 'close' | 'buffer';
interface Feature {
  id: string;
  kind: Kind;
  near: Point;
  // Track it belongs to, and the one it adds or reaches
  on: string;
  other?: string;
  // Right is +1 and left is -1, seen in the direction of travel.
  hand: number;
  length: number;
  children: Feature[];
}
interface Lane {
  base: string;
  lane: number;
  whole: boolean;
}
interface Base {
  id: string;
  closed: boolean;
  start: Pose;
  atoms: Atom[];
  // Distance at each atom's start, and the whole length
  at: number[];
  length: number;
  poses: XY[];
  solution: Solution;
}
const shift = (p: XY, side: number): XY => ({
  x: p.x - Math.sin(p.yaw) * side,
  z: p.z + Math.cos(p.yaw) * side,
  yaw: p.yaw,
});
const pieceShape = (length: number, curve?: number) => {
  if (!curve) return [{ length, curvature: 0 }];
  const [r, degrees] = curves[Math.abs(curve)];
  return [{ length: r * degrees * rad, curvature: Math.sign(curve) / r }];
};
const away = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Distance along a drawn line to the place nearest to a point
function progress(points: readonly Point[], closed: boolean, p: Point) {
  let best = Infinity,
    at = 0,
    s = 0;
  const n = points.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = points[i],
      b = points[(i + 1) % n],
      l = away(a, b) || 1;
    const t = Math.max(
      0,
      Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l),
    );
    const d = Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1]));
    if (d < best) [best, at] = [d, s + t * l];
    s += l;
  }
  return { s: at, d: best, total: s };
}
const rightward = (points: readonly Point[]) =>
  points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0) > 0;

export function design(input: Design): Result {
  budget.left = patience;
  if (!measured(input))
    return {
      findings: [{ level: 'error', text: `All measures are millimetres on the table, from ${-reach} to ${reach}.` }],
      places: [],
      crossings: [],
    };
  let current = input,
    result: Result | undefined;
  const turned = new Set<string>();
  // Findings point at places in the drawing, whatever the size of the track.
  let scale = 1;
  const drawn = (list: Finding[]) =>
    list.map((f) => (f.at ? { ...f, at: [Math.round(f.at[0] / scale), Math.round(f.at[1] / scale)] as const } : f));
  // A drawing seldom matches the size of the table. Shrink it until it fits.
  for (let round = 0; round < 5; round++) {
    try {
      result = solve(current);
    } catch (error) {
      if (error instanceof Exhausted) {
        const text =
          'This design has too many possibilities to try at once. Start with the main tracks and fewer corners, then add the rest in steps.';
        return { findings: [{ level: 'error', text }], places: [], crossings: [] };
      }
      if (!(error instanceof DesignError)) throw error;
      if (error.link && !turned.has(error.link)) {
        // A sketch has no arrows. Try the link in the other direction before giving up.
        turned.add(error.link);
        current = { ...current, tracks: current.tracks.map((t) => (t.id === error.link ? reversed(t) : t)) };
        round--;
        continue;
      }
      return { findings: drawn([{ level: 'error', text: error.message, at: error.at }]), places: [], crossings: [] };
    }
    const { board } = input,
      box = result.network && bounds(result.network);
    if (!box || !board || board.outline || (!board.width && !board.depth)) break;
    const across = rim(input, 'left') + rim(input, 'right'),
      deep = rim(input, 'back') + rim(input, 'front');
    const share = Math.min(
      board.width ? Math.max(100, board.width - across) / (box.right - box.left) : 1,
      board.depth ? Math.max(100, board.depth - deep) / (box.front - box.back) : 1,
    );
    if (share >= 0.9995) break;
    if (round === 4) {
      const least = [box.right - box.left + across, box.front - box.back + deep].map((v) => Math.ceil(v / 10) * 10);
      result.findings.unshift({
        level: 'error',
        text: `This does not fit on the table. It needs at least ${least[0]} × ${least[1]} mm. Use fewer or shorter tracks, tighter curves${across + deep > 4 * edge ? ', smaller margins' : ''} or a larger table.`,
      });
      break;
    }
    current = scaled(current, share * 0.99);
    scale *= share * 0.99;
  }
  for (const id of turned)
    result!.findings.push({
      level: 'note',
      text: `“${input.tracks.find((t) => t.id === id)?.name ?? id}” leaves where its end was drawn, because trains run that way round.`,
    });
  result!.findings = drawn(result!.findings);
  return result!;
}
function measured(value: unknown): boolean {
  if (typeof value === 'number') return Math.abs(value) <= reach;
  return !value || typeof value !== 'object' || Object.values(value).every(measured);
}
const reversed = (t: TrackDesign): TrackDesign =>
  t.kind === 'link'
    ? { ...t, from: t.to, near: t.end, to: t.from, end: t.near, points: t.points?.slice().reverse() }
    : t;
function scaled(d: Design, k: number): Design {
  const p = (q: Point): Point => [q[0] * k, q[1] * k];
  const near = <T extends { near: Point }>(o: T) => ({ ...o, near: p(o.near) });
  return {
    ...d,
    tracks: d.tracks.map((t) => {
      const o = { ...t } as Record<string, unknown>;
      for (const key of ['near', 'until', 'end']) if (o[key]) o[key] = p(o[key] as Point);
      if (o.points) o.points = (o.points as Point[]).map(p);
      return o as unknown as TrackDesign;
    }),
    crossovers: d.crossovers?.map(near),
    crossings: d.crossings?.map(near),
    places: d.places?.map(near),
    heights: d.heights?.map(near),
    turntables: d.turntables?.map((t) => ({ ...t, fans: t.fans.map((f) => ({ ...f, towards: p(f.towards) })) })),
  };
}
function bounds(network: Network) {
  const box = { left: Infinity, right: -Infinity, back: Infinity, front: -Infinity };
  for (const run of network.runs)
    for (let s = 0; s <= run.length + 19; s += 20) {
      const p = network.sample(run, s);
      box.left = Math.min(box.left, p.x);
      box.right = Math.max(box.right, p.x);
      box.back = Math.min(box.back, p.z);
      box.front = Math.max(box.front, p.z);
    }
  for (const { x, z } of network.turntables) {
    const r = turntable.pit / 2;
    box.left = Math.min(box.left, x - r);
    box.right = Math.max(box.right, x + r);
    box.back = Math.min(box.back, z - r);
    box.front = Math.max(box.front, z + r);
  }
  return box;
}

function solve(input: Design): Result {
  const findings: Finding[] = [];
  const tracks = new Map(input.tracks.map((t) => [t.id, t]));
  if (!input.tracks.length) throw new DesignError('Add at least one track.');
  if (tracks.size !== input.tracks.length) throw new DesignError('Two tracks have the same id.');
  const first = input.tracks[0];
  if (first.kind !== 'loop' && first.kind !== 'line')
    throw new DesignError('The first track has to be a loop or a line. The train starts there.');
  const tables = new Map((input.turntables ?? []).map((t) => [t.track, t])),
    fans = new Map((input.turntables ?? []).flatMap((t) => t.fans.map((f) => [f.id, f])));
  const named = (id: string) => tracks.get(id)?.name ?? (fans.has(id) ? (fans.get(id)!.name ?? 'Stall') : id);
  const known = (id: string, by: string) => {
    if (!tracks.has(id)) throw new DesignError(`“${by}” names a track “${id}” that does not exist.`);
  };

  // ---- Turntables. Each lies at the end of a spur that leads away from its track.
  for (const t of input.turntables ?? []) {
    const name = t.name ?? t.id,
      to = tracks.get(t.track);
    known(t.track, name);
    if (to!.kind !== 'spur' || !to!.points?.length)
      throw new DesignError(`“${name}” needs a spur of its own with points that lead away from the other tracks. The last point is the middle of the turntable.`);
    if (tables.get(t.track) !== t) throw new DesignError(`“${named(t.track)}” can lead to one turntable only.`);
    if (tracks.has(t.id) || fans.has(t.id) || input.turntables!.some((o) => o !== t && o.id === t.id)) throw new DesignError(`Something else is called “${t.id}” already. Give the turntable another id.`);
    const count = t.fans.reduce((n, f) => n + f.tracks, 0);
    if (!count) throw new DesignError(`“${name}” has no tracks around it. Add a group to its fans.`);
    if (count > turntable.positions - 1) throw new DesignError(`“${name}” has room for ${turntable.positions - 1} tracks besides the one that leads to it, not ${count}.`);
    for (const f of t.fans) if (tracks.has(f.id) || fans.get(f.id) !== f) throw new DesignError(`Something else is called “${f.id}” already. Give these tracks of “${name}” another id.`);
  }

  // ---- Lanes. Every track beside another shares its corridor and straight lengths.
  const lanes = new Map<string, Lane>();
  const own = (t: TrackDesign) =>
    t.kind === 'loop' || t.kind === 'line' || t.kind === 'link' || (t.kind === 'spur' && !!t.points);
  const outlineOf = (id: string): { points: readonly Point[]; closed: boolean } => {
    const t = tracks.get(id)!;
    if (t.kind === 'loop' || t.kind === 'line') return { points: t.points, closed: t.kind === 'loop' };
    if (t.kind === 'spur') {
      const points = [t.near, ...(t.points ?? [])];
      if (tables.has(id)) {
        // The rails end at the pit.
        const [from, hub] = points.slice(-2),
          d = away(from, hub);
        if (d < hubReach + 100) throw new DesignError(`Leave at least 300 mm between the turntable of “${named(id)}” and the point before it, so that the track runs straight to the pit.`, hub);
        points[points.length - 1] = [hub[0] + ((from[0] - hub[0]) * hubReach) / d, hub[1] + ((from[1] - hub[1]) * hubReach) / d];
      }
      return { points, closed: false };
    }
    if (t.kind === 'link') return { points: [t.near, ...(t.points ?? []), t.end], closed: false };
    return outlineOf(lanes.get(id)!.base);
  };
  function handOf(track: string, side: Side) {
    if (side === 'right') return 1;
    if (side === 'left') return -1;
    const { points, closed } = outlineOf(track);
    if (!closed)
      throw new DesignError(`“${named(track)}” is not a loop. Say left or right in its running direction.`);
    return rightward(points) === (side === 'inside') ? 1 : -1;
  }
  const pending = new Set(input.tracks);
  while (pending.size) {
    const before = pending.size;
    for (const t of pending) {
      if (own(t)) lanes.set(t.id, { base: t.id, lane: 0, whole: true });
      else {
        const beside = t.kind === 'spur' ? t.from : (t as { beside: string }).beside;
        known(beside, named(t.id));
        const parent = lanes.get(beside);
        if (!parent) continue;
        const side = (t as { side?: Side }).side ?? (outlineOf(beside).closed ? 'inside' : 'right');
        lanes.set(t.id, {
          base: parent.base,
          lane: parent.lane + handOf(beside, side),
          whole: t.kind === 'parallel' && parent.whole,
        });
        if (t.kind === 'parallel' && !parent.whole)
          throw new DesignError(`“${named(t.id)}” has to run beside a loop or a line. Make it a siding.`);
      }
      pending.delete(t);
    }
    if (pending.size === before) throw new DesignError('Some tracks lie beside each other in a circle.');
  }
  for (const [id, { base, lane, whole }] of lanes)
    for (const [other, o] of lanes)
      if (id < other && o.base === base && o.lane === lane && (o.whole || whole))
        throw new DesignError(
          `“${named(id)}” and “${named(other)}” would lie in the same place. Put one of them on the other side.`,
        );

  // A tangle can't be solved. Say so before trying.
  const sides = input.tracks.filter(own).flatMap((t) => {
    const { points, closed } = outlineOf(t.id);
    return points.slice(closed ? 0 : 1).map((b, i) => [points.at(closed ? i - 1 : i)!, b] as const);
  });
  const across = (a: Point, b: Point, c: Point) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  let tangle = 0;
  sides.forEach(([a, b], i) => {
    for (const [c, d] of sides.slice(i + 1))
      if (across(a, b, c) * across(a, b, d) < 0 && across(c, d, a) * across(c, d, b) < 0) tangle++;
  });
  if (tangle > 24) throw new DesignError(`Tracks cross in ${tangle} places. Spread them out to nine or fewer.`);

  // ---- Features. Each needs straight track on one side of its base.
  const features = new Map<string, Feature[]>();
  const all: Feature[] = [];
  function feature(f: Omit<Feature, 'children' | 'hand' | 'length'> & Partial<Feature>) {
    const made: Feature = { hand: 0, length: 0, children: [], ...f };
    all.push(made);
    return made;
  }
  for (const t of input.tracks) {
    if (t.kind === 'siding') {
      const hand = lanes.get(t.id)!.lane - lanes.get(t.beside)!.lane;
      const span = { on: t.beside, other: t.id, hand };
      if (t.until && spread(t.beside, t.near, t.until)) {
        feature({ id: t.id, kind: 'open', near: t.near, ...span });
        feature({ id: t.id, kind: 'close', near: t.until, ...span });
      } else {
        const near: Point = t.until
          ? [(t.near[0] + t.until[0]) / 2, (t.near[1] + t.until[1]) / 2]
          : t.near;
        const length = Math.max(0, (t.length ?? (t.until ? away(t.near, t.until) : 1080)) - 720);
        feature({ id: t.id, kind: 'siding', near, length, ...span });
      }
    } else if (t.kind === 'spur' && !t.points) {
      const hand = lanes.get(t.id)!.lane - lanes.get(t.from)!.lane;
      feature({ id: t.id, kind: 'stub', near: t.near, on: t.from, other: t.id, hand, length: t.length ?? 720 });
    } else if (t.kind === 'spur' || t.kind === 'link') {
      known(t.from, named(t.id));
      const aim = t.points?.[0] ?? (t as { end: Point }).end;
      feature({ id: t.id, kind: 'leave', near: t.near, on: t.from, other: t.id, hand: sideOf(t.from, t.near, aim) });
      if (t.kind === 'link') {
        known(t.to, named(t.id));
        const last = t.points?.at(-1) ?? t.near;
        feature({ id: t.id, kind: 'arrive', near: t.end, on: t.to, other: t.id, hand: sideOf(t.to, t.end, last) });
      }
    } else if (t.kind === 'line') {
      feature({ id: t.id + ' start', kind: 'buffer', near: t.points[0], on: t.id });
      feature({ id: t.id + ' end', kind: 'buffer', near: t.points.at(-1)!, on: t.id });
    }
  }
  input.crossovers?.forEach((c, i) => {
    const id = 'crossover ' + (i + 1);
    known(c.from, id);
    known(c.to, id);
    const a = lanes.get(c.from)!,
      b = lanes.get(c.to)!;
    if (a.base !== b.base || Math.abs(a.lane - b.lane) !== 1)
      throw new DesignError(
        `The crossover from “${named(c.from)}” to “${named(c.to)}” needs two tracks side by side.`,
        c.near,
      );
    const hand = b.lane - a.lane;
    feature({ id, kind: 'cross', near: c.near, on: c.from, other: c.to, hand });
    if (c.both) feature({ id: id + ' back', kind: 'cross', near: c.near, on: c.to, other: c.from, hand: -hand });
  });
  // A bridge drawn where tracks cross is the crossing itself. It needs no straight of its own.
  const spans = (input.places ?? []).filter((p) => p.kind === 'bridge' && tracks.has(p.track) && meets(p));
  function meets(p: { track: string; near: Point }) {
    const lines = input.tracks.filter(own).map((t) => {
      const { points, closed } = outlineOf(t.id);
      return points.slice(closed ? 0 : 1).map((b, i) => ({ t: t.id, a: points.at(closed ? i - 1 : i)!, b }));
    });
    const mine = lines.find((l) => l[0]?.t === lanes.get(p.track)!.base) ?? [];
    return mine.some(({ a, b }) =>
      lines.flat().some(({ a: c, b: d }) => {
        const [ux, uz, vx, vz] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]],
          det = ux * vz - uz * vx;
        if (Math.abs(det) < 1) return false;
        const s = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / det,
          r = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / det;
        return s > 0.02 && s < 0.98 && r > 0.02 && r < 0.98 && away([a[0] + ux * s, a[1] + uz * s], p.near) < 350;
      }),
    );
  }
  for (const p of input.places ?? []) {
    if (spans.includes(p)) continue;
    known(p.track, p.name ?? p.id);
    feature({ id: p.id, kind: 'place', near: p.near, on: p.track, length: p.length ?? (p.kind === 'station' ? 900 : 560) });
  }
  for (const f of all) {
    if (f.kind !== 'leave' && f.kind !== 'arrive') continue;
    const { base, lane } = lanes.get(f.on)!;
    const between = [...lanes].find(([, l]) => l.base === base && l.whole && l.lane === lane + f.hand);
    if (between)
      throw new DesignError(
        `“${named(f.id)}” would cut across “${named(between[0])}”. Join it to “${named(between[0])}” instead.`,
        f.near,
      );
  }
  function spread(track: string, a: Point, b: Point) {
    // Two ends on different sides of the drawing need a siding that follows the bends.
    const { points, closed } = outlineOf(track),
      n = points.length;
    const nearest = (p: Point) => {
      let best = Infinity,
        at = 0;
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const { d } = progress([points[i], points[(i + 1) % n]], false, p);
        if (d < best) [best, at] = [d, i];
      }
      return at;
    };
    const i = nearest(a),
      j = nearest(b);
    if (i === j) return false;
    const heading = (k: number) => {
      const p = points[k],
        q = points[(k + 1) % n];
      return Math.atan2(q[1] - p[1], q[0] - p[0]);
    };
    return Math.abs(Math.sin((heading(i) - heading(j)) / 2)) > 0.09;
  }
  function sideOf(track: string, at: Point, aim: Point) {
    const { points, closed } = outlineOf(track);
    const { s, total } = progress(points, closed, at);
    const q = (d: number) => along2(points, closed, ((d % total) + total) % total);
    const a = q(Math.max(0, s - 5)),
      b = q(s + 5);
    return (b[0] - a[0]) * (aim[1] - at[1]) - (b[1] - a[1]) * (aim[0] - at[0]) >= 0 ? 1 : -1;
  }
  function along2(points: readonly Point[], closed: boolean, s: number): Point {
    const n = points.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = points[i],
        b = points[(i + 1) % n],
        l = away(a, b);
      if (s <= l) return [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l];
      s -= l;
    }
    return points[closed ? 0 : n - 1];
  }

  // What lies beside a siding goes between its turnouts.
  const sum = (list: readonly number[]) => list.reduce((s, sku) => s + straights[sku], 0);
  const fills = new Map<Feature, number[]>();
  function need(f: Feature): number {
    if (f.kind === 'siding') return 720 + f.children.reduce((s, c) => s + need(c), 0) + sum(filler(f));
    if (f.kind === 'stub') return 360 + f.children.reduce((s, c) => s + need(c), 0) + sum(filler(f)) + 77.5;
    if (f.kind === 'place') return f.children.reduce((s, c) => s + need(c), 0) + sum(filler(f));
    if (f.kind === 'leave' || f.kind === 'arrive') return 188.3;
    if (f.kind === 'buffer') return 77.5;
    return 360;
  }
  function filler(f: Feature) {
    let list = fills.get(f);
    if (!list) {
      const rest = f.length - f.children.reduce((s, c) => s + need(c), 0);
      list = rest > 20 ? (lengthsNear(rest, 60, 1)[0]?.pieces ?? [24172]) : [];
      if (f.kind === 'siding' && !list.length && !f.children.length) list = [24172];
      fills.set(f, list);
    }
    return list;
  }
  const isLong = (f: Feature) => f.kind === 'siding' || f.kind === 'stub';
  const top: Feature[] = [];
  for (const f of all) {
    const on = lanes.get(f.on)!;
    // On a siding: inside that siding
    let host = all.find((g) => g !== f && isLong(g) && (g.other === f.on || (f.kind === 'cross' && g.other === f.other)));
    // Beside a siding: share its stretch
    if (!host && (f.kind === 'place' || isLong(f)))
      host = all.find(
        (g) =>
          g !== f &&
          isLong(g) &&
          !within(f, g) &&
          !rests(g, f) &&
          lanes.get(g.on)!.base === on.base &&
          (f.kind === 'place' || lanes.get(g.other!)!.lane !== lanes.get(f.other!)!.lane) &&
          away(f.near, g.near) < 0.5 * (g.length + 720) + (f.kind === 'place' ? 200 : 0.25 * f.length),
      );
    if (host && !within(host, f)) host.children.push(f);
    else top.push(f);
  }
  // Whether g lies on a track that f adds
  function rests(g: Feature, f: Feature): boolean {
    if (g.on === f.other) return true;
    const below = all.find((o) => o !== g && isLong(o) && o.other === g.on);
    return !!below && rests(below, f);
  }
  function within(f: Feature, g: Feature): boolean {
    return f.children.some((c) => c === g || within(c, g));
  }
  for (const f of top) {
    const { base } = lanes.get(f.on)!;
    features.set(base, [...(features.get(base) ?? []), f]);
  }

  // ---- Lay each base track.
  const radii =
    input.curves === 'wide' ? [515, 437.5] : input.curves === 'medium' ? [515, 437.5] : [515, 437.5, 360];
  const bases = new Map<string, Base>();
  const turnouts: Record<string, { sku: number }> = {};
  const poseOf = new Map<string, XY>();
  function layBase(t: TrackDesign): Base {
    const { points, closed } = outlineOf(t.id);
    const list = (features.get(t.id) ?? []).slice();
    const beside = [...lanes].filter(([id, l]) => l.base === t.id && id !== t.id).map(([, l]) => l.lane);
    const mine = points.slice();
    let from: Pose | undefined, to: Pose | undefined;
    const head: Step[] = [],
      tail: Step[] = [];
    if (t.kind === 'spur' || t.kind === 'link') {
      // After the turnout, either swing back beside the track or on to 30°.
      const T = poseOf.get(t.id + ' leave')!,
        hand = all.find((f) => f.id === t.id && f.kind === 'leave')!.hand;
      const next = mine[1] ?? mine[0];
      const joiner = joinerFor(T, hand, next);
      const step: Step = { at: t.id + ' leave', path: 'branch' };
      head.push(step, joiner);
      from = after(T, hand, joiner);
      mine[0] = [from.x, from.z];
      if (t.kind === 'link') {
        const E = poseOf.get(t.id + ' arrive')!,
          h = all.find((f) => f.id === t.id && f.kind === 'arrive')!.hand;
        // Work backwards from the points: the same shape, mirrored.
        const reverse = { ...E, yaw: E.yaw + Math.PI };
        const j = joinerFor(reverse, -h, mine.at(-2)!);
        const p = after(reverse, -h, j);
        to = { x: p.x, z: p.z, yaw: p.yaw + 180 };
        mine[mine.length - 1] = [to.x, to.z];
        tail.push(-(j as number), { at: t.id + ' arrive', path: 'branch', back: true });
      }
    }
    const reserve = list.map((f) => ({ near: f.near, need: need(f) }));
    const found = fit({
      outline: mine,
      closed,
      radii,
      lanes: beside,
      reserve,
      from,
      to,
    });
    if (!found.length)
      throw new DesignError(
        closed || !to
          ? `No C Track pieces follow “${named(t.id)}”. ${beside.length ? 'Tracks beside it need gentle bends in one direction. ' : ''}Give it more room or fewer corners.`
          : `“${named(t.id)}” cannot reach its other end. Move that end further away, or let it arrive in the running direction.`,
        points[0],
        t.kind === 'link' ? t.id : undefined,
      );
    let base: Base | undefined, problem: unknown;
    for (const solution of found.slice(0, 12)) {
      try {
        base = build(t, closed, settle(solution, reserve), list, head, tail);
        break;
      } catch (error) {
        if (!(error instanceof DesignError)) throw error;
        problem ??= error;
      }
    }
    if (!base) throw problem;
    return base;
  }
  function joinerFor(T: XY, hand: number, next: Point): Step {
    const out = advance(T, pieceShape(0, 24224 * hand), 1e6);
    const turn = Math.atan2(next[1] - out.z, next[0] - out.x) - T.yaw;
    const ahead = (Math.atan2(Math.sin(turn), Math.cos(turn)) / rad) * hand;
    return ahead > 14 ? 24206 * hand : -24224 * hand;
  }
  function after(T: XY, hand: number, joiner: Step): Pose {
    let p = advance(T, pieceShape(0, 24224 * hand), 1e6);
    p = advance(p, pieceShape(0, joiner as number), 1e6);
    return { x: p.x, z: p.z, yaw: Math.round((p.yaw / rad) * 10) / 10 };
  }

  function build(
    t: TrackDesign,
    closed: boolean,
    solution: Solution,
    list: Feature[],
    head: Step[],
    tail: Step[],
  ): Base {
    const { sides, placed } = solution;
    const events = sides.map(() => [] as Feature[]);
    list.forEach((f, i) => {
      const { side, order } = placed[i];
      events[side][order] = f;
    });
    const active = new Map<string, number>();
    for (const [id, l] of lanes) if (l.base === t.id && l.whole) active.set(id, l.lane);
    // A siding that runs past the start is already there when the loop begins.
    const open = new Set<string>();
    for (const f of events.flat()) {
      if (f.kind === 'open') open.add(f.other!);
      if (f.kind === 'close') {
        if (!open.delete(f.other!)) active.set(f.other!, lanes.get(f.other!)!.lane);
      }
    }
    if (!closed && [...active].some(([id]) => !lanes.get(id)!.whole))
      throw new DesignError(`The two ends of a siding beside “${named(t.id)}” are the wrong way round.`);

    const atoms: Atom[] = [];
    const push = (length: number, ops: Record<string, Op[]>, extra?: Partial<Atom>) => {
      const map = new Map<string, Op[]>();
      for (const id of active.keys()) map.set(id, [{ add: straightFor(length) }]);
      for (const [id, l] of Object.entries(ops)) map.set(id, l);
      atoms.push({ length, ops: map, ...extra });
      return atoms.at(-1)!;
    };
    const fill = (pieces: readonly number[], flat = false) => {
      for (const sku of pieces) push(straights[sku], Object.fromEntries([...active.keys()].map((id) => [id, [{ add: sku }]])), { flat });
    };
    const turnout = (id: string, hand: number) => {
      turnouts[id] = { sku: hand > 0 ? rightHand : leftHand };
      return id;
    };
    // A 360 mm stretch in all the other tracks
    const stretch = (ops: Record<string, Op[]>) => {
      const others = [...active.keys()].filter((id) => !(id in ops));
      push(360, { ...Object.fromEntries(others.map((id) => [id, [{ add: 24360 }]])), ...ops }, { flat: true });
    };
    function begin(f: Feature) {
      const T = turnout(f.id + ' in', f.hand);
      stretch({
        [f.on]: [{ split: T }, { add: 24172 }],
        [f.other!]: [{ open: T }, { add: -24224 * f.hand }],
      });
      active.set(f.other!, lanes.get(f.other!)!.lane);
    }
    function finish(f: Feature) {
      const T = turnout(f.id + ' out', -f.hand);
      stretch({
        [f.on]: [{ add: 24172 }, { join: T }],
        [f.other!]: [{ add: -24224 * f.hand }, { close: T }],
      });
      active.delete(f.other!);
    }
    function inner(f: Feature) {
      const children = f.children
        .map((c) => ({ c, s: progress(outlineOf(t.id).points, closed, c.near).s }))
        .sort((a, b) => a.s - b.s);
      const pieces = filler(f),
        cut = Math.floor(pieces.length / 2);
      fill(pieces.slice(0, cut), true);
      for (const { c } of children) put(c);
      fill(pieces.slice(cut), true);
    }
    function put(f: Feature) {
      if (!active.has(f.on))
        throw new DesignError(`“${named(f.on)}” has no straight track near “${named(f.id)}”.`, f.near);
      const taken = f.other && f.kind !== 'cross' && f.kind !== 'leave' && f.kind !== 'arrive' && f.kind !== 'close';
      if (taken && [...active.values()].includes(lanes.get(f.other!)!.lane))
        throw new DesignError(`Another track is already beside “${named(f.on)}” near “${named(f.id)}”.`, f.near);
      if (f.kind === 'open') begin(f);
      else if (f.kind === 'close') finish(f);
      else if (f.kind === 'siding') {
        begin(f);
        inner(f);
        finish(f);
      } else if (f.kind === 'stub') {
        begin(f);
        inner(f);
        const ops: Record<string, Op[]> = {};
        for (const id of active.keys()) ops[id] = [{ add: id === f.other ? 24977 : 24077 }];
        push(77.5, ops, { flat: true });
        active.delete(f.other!);
      } else if (f.kind === 'cross') {
        const a = turnout(f.id + ' in', f.hand),
          b = turnout(f.id + ' out', f.hand);
        stretch({
          [f.on]: [{ split: a }, { add: 24172 }],
          [f.other!]: [{ add: 24172 }, { join: b }],
          [f.id]: [{ open: a }, { close: b }],
        });
      } else if (f.kind === 'place') {
        const from = atoms.length;
        inner(f);
        (atoms[from].spots ??= []).push({ id: f.id, part: 'start' });
        (atoms.at(-1)!.spots ??= []).push({ id: f.id, part: 'end' });
      } else if (f.kind === 'buffer') {
        push(77.5, Object.fromEntries([...active.keys()].map((id) => [id, [{ add: id === f.on ? 24977 : 24077 }]])), { flat: true });
      } else {
        const T = turnout(f.id + ' ' + f.kind, f.kind === 'leave' ? f.hand : -f.hand);
        push(188.3, { [f.on]: [f.kind === 'leave' ? { split: T } : { join: T }] }, { flat: true });
      }
    }

    if (head.length) {
      const [turn, joiner] = head;
      const ops: Op[] = [{ open: (turn as { at: string }).at }];
      atoms.push({ length: 0, curve: 24224 * all.find((f) => f.id === t.id && f.kind === 'leave')!.hand, flat: true, ops: new Map([[t.id, ops]]) });
      atoms.push({ length: 0, curve: joiner as number, flat: true, ops: new Map([[t.id, [{ add: joiner }]]]) });
    }
    sides.forEach((side, i) => {
      for (const code of side.turn) {
        const [r, degrees] = curves[Math.abs(code)],
          sign = Math.sign(code);
        const ops = new Map<string, Op[]>();
        for (const [id, lane] of active) {
          const pieces = bend(r - sign * lane * spacing, sign * degrees);
          if (!pieces) throw new DesignError(`“${named(id)}” has no curve that fits beside “${named(t.id)}”.`);
          ops.set(id, pieces.map((add) => ({ add })));
        }
        atoms.push({ length: 0, curve: code, ops });
      }
      fill(side.gaps[0]);
      events[i].forEach((f, k) => {
        put(f);
        fill(side.gaps[k + 1]);
      });
    });
    if (t.kind === 'spur' && t.points) {
      const end = tables.has(t.id) ? turntable.connection : 24977;
      atoms.push({ length: straights[end], flat: true, ops: new Map([[t.id, [{ add: end }]]]) });
    }
    if (tail.length) {
      const [joiner, turn] = tail as [number, { at: string }];
      atoms.push({ length: 0, curve: joiner, flat: true, ops: new Map([[t.id, [{ add: joiner }]]]) });
      atoms.push({ length: 0, curve: 24224 * all.find((f) => f.id === t.id && f.kind === 'arrive')!.hand, flat: true, ops: new Map([[t.id, [{ close: turn.at }]]]) });
    }
    if (closed && atoms.length < 3) throw new DesignError(`“${named(t.id)}” is too short.`);
    for (const a of atoms) if (a.curve) a.length = pieceShape(0, a.curve)[0].length;

    // Walk once for positions.
    let start: Pose = solution.start;
    if (head.length) {
      const T = poseOf.get(t.id + ' leave')!;
      start = { x: T.x, z: T.z, yaw: T.yaw / rad };
    }
    const base: Base = { id: t.id, closed, start, atoms, at: [], length: 0, poses: [], solution };
    let pose: XY = { x: start.x, z: start.z, yaw: start.yaw * rad },
      s = 0;
    for (const atom of atoms) {
      base.at.push(s);
      base.poses.push(pose);
      // Where other tracks leave or join
      for (const [id, ops] of atom.ops)
        for (const op of ops) {
          const lane = shift(pose, (lanes.get(id)?.lane ?? 0) * spacing);
          if ('split' in op) poseOf.set(op.split, lane);
          if ('join' in op) poseOf.set(op.join, advance(lane, pieceShape(atom.length), atom.length));
        }
      pose = advance(pose, pieceShape(atom.length, atom.curve), atom.length);
      s += atom.length;
    }
    base.length = s;
    return base;
  }
  const waiting = input.tracks.filter(own);
  while (waiting.length) {
    const next = waiting.findIndex((t) => {
      if (t.kind === 'loop' || t.kind === 'line') return true;
      return (
        poseOf.has(t.id + ' leave') && (t.kind !== 'link' || poseOf.has(t.id + ' arrive'))
      );
    });
    if (next < 0) throw new DesignError(`“${named(waiting[0].id)}” has no track to leave from.`);
    const [t] = waiting.splice(next, 1);
    bases.set(t.id, layBase(t));
  }

  // ---- Where the loops begin. The train can change routes between two turnouts that every
  // route passes, so begin the longest such stretch.
  function rotate(base: Base) {
    const { atoms } = base,
      n = atoms.length;
    const marks: { atom: number; id: string; s: number; clear: boolean }[] = [];
    let depth = 0;
    for (let round = 0; round < 2; round++)
      atoms.forEach((a, i) => {
        for (const op of a.ops.get(base.id) ?? []) {
          if ('split' in op && returns(base, op.split)) depth++;
          if ('join' in op && returns(base, op.join)) depth = Math.max(0, depth - 1);
          if (!round) continue;
          if ('split' in op) marks.push({ atom: i, id: op.split, s: base.at[i], clear: depth === 0 });
          if ('join' in op)
            marks.push({ atom: (i + 1) % n, id: op.join, s: base.at[i] + a.length, clear: depth === 0 });
        }
      });
    if (!marks.length) return undefined;
    let best = marks[0],
      longest = -1;
    marks.forEach((m, i) => {
      const next = marks[(i + 1) % marks.length];
      const gap = marks.length === 1 ? base.length : (next.s - m.s + base.length) % base.length;
      const value = gap + (m.clear ? 1e5 : 0);
      if (value > longest) [longest, best] = [value, m];
    });
    return best;
  }
  // Turnouts on a base between which trains may use another track
  function returns(base: Base, turnout: string) {
    const f = all.find((o) => turnout.startsWith(o.id + ' ') && /^(in|out|leave|arrive)$/.test(turnout.slice(o.id.length + 1)));
    if (!f || f.kind === 'stub') return false;
    if (f.kind === 'leave' || f.kind === 'arrive') {
      const t = tracks.get(f.id)!;
      return t.kind === 'link' && lanes.get(t.from)!.base === base.id && lanes.get(t.to)!.base === base.id;
    }
    if (f.kind !== 'cross') return true;
    return all.some((o) => o.kind === 'cross' && o.on === f.other && o.other === f.on);
  }

  // Stations and turnouts that need more straight track in a row than the drawing has
  function crowd() {
    let most = 0,
      text = '';
    for (const base of bases.values()) {
      if (base.solution.drift <= 90) continue;
      const list = features.get(base.id) ?? [];
      for (let i = 0; i < base.solution.sides.length; i++) {
        const here = list.filter((_, k) => base.solution.placed[k]?.side === i),
          total = here.reduce((s, f) => s + need(f), 0);
        if (total <= most) continue;
        most = total;
        const words = here.map((f) =>
          f.kind === 'place' ? '“' + (input.places!.find((p) => p.id === f.id)!.name ?? f.id) + '”' : (f.kind === 'cross' ? 'the crossover' : 'the turnout') + (tracks.has(f.id) ? ' of “' + named(f.id) + '”' : ''),
        );
        text = ` On “${named(base.id)}”, ${words.join(' and ')} need${words.length > 1 ? '' : 's'} ${Math.round(total)} mm of straight track in a row, which bends the rest out of shape. Shorten a station or siding, or move something to another side.`;
      }
    }
    return text;
  }

  // ---- Crossings between tracks that are not joined there
  interface Pass {
    base: Base;
    // From and to, along the base
    a: number;
    b: number;
    track: string;
  }
  interface Crossing {
    passes: [Pass, Pass];
    at: Point;
    sharp: number;
    // The sides on which each pass has seen the other. Tracks that only come close stay on one.
    seen: number;
  }
  function crossings() {
    type Dot = { base: Base; track: string; s: number; x: number; z: number; yaw: number };
    const dots: Dot[] = [];
    for (const base of bases.values())
      base.atoms.forEach((atom, i) => {
        for (const [track, ops] of atom.ops) {
          const lane = lanes.get(track);
          if (!lane || ops.some((op) => 'open' in op || 'close' in op)) continue;
          const shape = pieceShape(atom.length, atom.curve),
            n = Math.max(1, Math.round(atom.length / 24));
          for (let k = 0; k < n; k++) {
            const s = ((k + 0.5) * atom.length) / n;
            const p = shift(advance(base.poses[i], shape, s), lane.lane * spacing);
            dots.push({ base, track, s: base.at[i] + s, ...p });
          }
        }
      });
    const cell = 62,
      grid = new Map<string, Dot[]>(),
      found: Crossing[] = [];
    // Tracks run together near a turnout.
    const together = (p: Dot, q: Dot) => {
      if (p.base === q.base) {
        const d = Math.abs(p.s - q.s);
        return Math.min(d, p.base.closed ? p.base.length - d : d) < 260;
      }
      const joined = (child: Dot, parent: Dot) => {
        const f = all.filter((o) => o.id === child.base.id && (o.kind === 'leave' || o.kind === 'arrive'));
        return f.some((o) => {
          if (lanes.get(o.on)!.base !== parent.base.id) return false;
          const T = poseOf.get(o.id + ' ' + o.kind)!;
          const end = o.kind === 'leave' ? child.s : child.base.length - child.s;
          return end < 520 && Math.hypot(parent.x - T.x, parent.z - T.z) < 560;
        });
      };
      return joined(p, q) || joined(q, p);
    };
    for (const q of dots) {
      const i = Math.floor(q.x / cell),
        j = Math.floor(q.z / cell);
      for (let di = -1; di < 2; di++)
        for (let dj = -1; dj < 2; dj++)
          for (const p of grid.get(i + di + ',' + (j + dj)) ?? []) {
            if (Math.hypot(p.x - q.x, p.z - q.z) > 60 || together(p, q)) continue;
            const [u, v] = p.base === q.base ? (p.s < q.s ? [p, q] : [q, p]) : [p, q];
            const same = found.find(
              ({ passes: [a, b] }) =>
                a.base === u.base &&
                b.base === v.base &&
                u.s > a.a - 260 &&
                u.s < a.b + 260 &&
                v.s > b.a - 260 &&
                v.s < b.b + 260,
            );
            const sharp = Math.abs(Math.sin(p.yaw - q.yaw));
            const beside = (o: Dot, x: number, z: number) => (z - o.z) * Math.cos(o.yaw) - (x - o.x) * Math.sin(o.yaw);
            const sides = (beside(u, v.x, v.z) < 0 ? 1 : 2) | (beside(v, u.x, u.z) < 0 ? 4 : 8);
            if (same) {
              same.passes[0].a = Math.min(same.passes[0].a, u.s);
              same.passes[0].b = Math.max(same.passes[0].b, u.s);
              same.passes[1].a = Math.min(same.passes[1].a, v.s);
              same.passes[1].b = Math.max(same.passes[1].b, v.s);
              same.sharp = Math.max(same.sharp, sharp);
              same.seen |= sides;
            } else
              found.push({
                passes: [
                  { base: u.base, a: u.s, b: u.s, track: u.track },
                  { base: v.base, a: v.s, b: v.s, track: v.track },
                ],
                at: [(p.x + q.x) / 2, (p.z + q.z) / 2],
                sharp,
                seen: sides,
              });
          }
      const key = i + ',' + j;
      const list = grid.get(key);
      if (list) list.push(q);
      else grid.set(key, [q]);
    }
    for (const c of found) {
      const [a] = c.passes,
        p = locate(a.base, (a.a + a.b) / 2);
      c.at = [p.x, p.z];
    }
    // The last check reports tracks that come too close without crossing.
    return found.filter((c) => c.seen === 15);
  }
  function locate(base: Base, s: number): XY {
    let i = base.at.findLastIndex((v) => v <= s + 1e-6);
    i = Math.max(0, i);
    return advance(base.poses[i], pieceShape(base.atoms[i].length, base.atoms[i].curve), s - base.at[i]);
  }
  // Nearest distance on a base to a point beside one of its lanes
  function nearest(track: string, p: Point) {
    const lane = lanes.get(track)!,
      base = bases.get(lane.base)!;
    let best = Infinity,
      at = 0;
    for (let s = 0; s < base.length; s += 10) {
      const q = shift(locate(base, s), lane.lane * spacing),
        d = Math.hypot(q.x - p[0], q.z - p[1]);
      if (d < best) [best, at] = [d, s];
    }
    return { base, s: at, d: best };
  }

  // ---- Heights. Turnouts, stations and crossings are level. Ramps use all the track between.
  interface Level {
    a: number;
    b: number;
    y?: number;
    // What needs it, for messages
    by?: string[];
  }
  const zones = new Map<Base, Level[]>();
  for (const base of bases.values()) {
    const list: Level[] = [];
    base.atoms.forEach((atom, i) => {
      if (!atom.flat) return;
      const a = base.at[i],
        b = a + atom.length,
        last = list.at(-1);
      const by = (atom.spots ?? []).map((s) => '“' + (input.places!.find((p) => p.id === s.id)?.name ?? s.id) + '”');
      for (const ops of atom.ops.values())
        for (const op of ops) {
          const id = 'split' in op ? op.split : 'join' in op ? op.join : undefined;
          if (id) by.push('the turnout of “' + named(id.replace(/ (in|out|leave|arrive)$/, '')) + '”');
        }
      if (last && a - last.b < 1) {
        last.b = b;
        last.by!.push(...by);
      } else list.push({ a, b, by });
    });
    zones.set(base, list);
  }
  const met = crossings();
  const fixed = (input.heights ?? []).map((h) => {
    known(h.track, 'A height');
    return { ...nearest(h.track, h.near), y: Math.max(0, h.height) };
  });
  // What stood in the way of a ramp
  const blockers = new Set<string>();
  // Under or over, for each crossing
  const wishes = met.map(({ at, passes }) => {
    const wish = input.crossings
      ?.map((c) => ({ c, d: away(c.near, at) }))
      .sort((a, b) => a.d - b.d)
      .find(({ d }) => d < 400)?.c.over ?? spans.find((p) => away(p.near, at) < 400)?.track;
    if (!wish) return undefined;
    const [a, b] = passes;
    if (a.base === b.base) return wish === 'first' ? 0 : wish === 'second' ? 1 : undefined;
    const base = lanes.get(wish)?.base;
    return base === a.base.id ? 0 : base === b.base.id ? 1 : undefined;
  });

  interface Heights {
    levels: Map<Base, (Level & { y: number })[]>;
    grade: number;
    where?: { base: Base; s: number };
    climb: number;
  }
  function heights(over: readonly number[], rise: number): Heights | undefined {
    const levels = new Map<Base, (Level & { y: number })[]>();
    let grade = 0,
      climb = 0,
      where: Heights['where'];
    for (const base of [...bases.values()]) {
      const { length, closed } = base;
      let list: Level[] = zones.get(base)!.map((z) => ({ ...z }));
      const design = tracks.get(base.id)!;
      const put = (a: number, b: number, y: number) => {
        // Meet a level stretch, or make one.
        const hit = list.filter((z) => z.a < b + 90 && z.b > a - 90);
        const by = hit.flatMap((z) => z.by ?? []);
        for (const z of hit)
          if (z.y !== undefined && Math.abs(z.y - y) > 0.5) {
            for (const name of by) blockers.add(name);
            return false;
          }
        list = list.filter((z) => !hit.includes(z));
        list.push({ a: Math.min(a, ...hit.map((z) => z.a)), b: Math.max(b, ...hit.map((z) => z.b)), y, by });
        return true;
      };
      for (const f of fixed)
        if (f.base === base && !put(Math.max(0, f.s - 60), Math.min(length, f.s + 60), f.y)) return undefined;
      if (fixed.some((f) => f.base === base)) for (const z of list) if (z.y !== undefined) z.by = [...(z.by ?? []), 'the height you set'];
      // Both ends of a branch have the height of the track they join.
      if (design.kind === 'spur' || design.kind === 'link') {
        const at = (kind: 'leave' | 'arrive', on: string) => {
          const T = poseOf.get(design.id + ' ' + kind)!;
          const { base: parent, s } = nearest(on, [T.x, T.z]);
          return levels.has(parent) ? heightAt(levels.get(parent)!, parent, s) : 0;
        };
        if (!put(0, base.at[2] ?? length, at('leave', design.from))) return undefined;
        if (design.kind === 'link' && !put(base.at.at(-2)!, length, at('arrive', design.to))) return undefined;
      }
      for (const [k, { passes, sharp }] of met.entries())
        for (const side of [0, 1] as const) {
          if (passes[side].base !== base) continue;
          const wide = 34 / Math.max(0.25, sharp);
          const a = passes[side].a - wide,
            b = passes[side].b + wide,
            y = over[k] === side ? rise : 0;
          // Explicit heights decide first.
          const set = list.find((z) => z.y !== undefined && z.a < b + 90 && z.b > a - 90);
          if (set && fixed.length && (over[k] === side ? set.y! >= clearHeight + deck : set.y! <= 40)) continue;
          if (!closed || (a >= 0 && b <= length)) {
            if (!put(Math.max(0, a), Math.min(length, b), y)) return undefined;
          } else if (a < 0) {
            if (!put(0, b, y) || !put(length + a, length, y)) return undefined;
          } else if (!put(a, length, y) || !put(0, b - length, y)) return undefined;
        }
      list.sort((a, b) => a.a - b.a);
      const set = list.filter((z) => z.y !== undefined);
      if (!set.length) {
        levels.set(base, [{ a: 0, b: length, y: 0 }]);
        continue;
      }
      // Level stretches without a height of their own share the climb around them, so that all
      // ramps between two fixed heights are equally steep.
      const order = closed ? [...list, ...list.map((z) => ({ ...z, a: z.a + length, b: z.b + length }))] : list;
      const k0 = list.findIndex((z) => z.y !== undefined);
      for (const z of list.slice(0, closed ? 0 : k0)) z.y = list[k0].y;
      for (let k = k0; k < (closed ? k0 : 0) + list.length; ) {
        let next = k + 1;
        while (order[next] && order[next].y === undefined) next++;
        const from = order[k].y!,
          to = order[next]?.y ?? from;
        const rooms = [];
        for (let q = k; q < Math.min(next, order.length - 1); q++) {
          const room = Math.max(1, order[q + 1].a - order[q].b);
          rooms.push(room - easeFor(room));
        }
        const all = rooms.reduce((a, b) => a + b, 0);
        let part = 0;
        for (let q = k + 1; q < Math.min(next, order.length); q++) {
          part += rooms[q - k - 1];
          list[q % list.length].y = from + ((to - from) * part) / all;
        }
        k = next;
      }
      const done = list as (Level & { y: number })[];
      levels.set(base, done);
      done.forEach((z, i) => {
        const next = done[i + 1] ?? (closed ? { ...done[0], a: done[0].a + length } : undefined);
        if (!next) return;
        const dy = Math.abs(next.y - z.y);
        if (dy < 0.01) return;
        const room = next.a - z.b,
          g = room > 80 ? dy / (room - easeFor(room)) : 9;
        climb += dy;
        if (g > grade) [grade, where] = [g, { base, s: z.b + room / 2 }];
      });
    }
    return { levels, grade, climb, where };
  }
  function heightAt(list: (Level & { y: number })[], base: Base, s: number) {
    const hit = list.find((z) => s >= z.a - 1 && s <= z.b + 1);
    if (hit) return hit.y;
    const next = list.find((z) => z.a > s) ?? { ...list[0], a: list[0].a + base.length },
      last = list.findLast((z) => z.b < s) ?? { ...list.at(-1)!, b: list.at(-1)!.b - base.length };
    return last.y + ((next.y - last.y) * (s - last.b)) / Math.max(1, next.a - last.b);
  }
  let chosen: Heights | undefined,
    over: number[] = [];
  if (met.length > 9)
    throw new DesignError(`Tracks cross in ${met.length} places. Spread them out to nine or fewer.`, met[0].at);
  for (const rise of rises) {
    if (chosen && (!met.length || chosen.grade * 100 <= steep)) break;
    for (let mask = 0; mask < 1 << met.length; mask++) {
      const pick = met.map((_, k) => wishes[k] ?? ((mask >> k) & 1));
      if (met.some((_, k) => wishes[k] !== undefined && (mask >> k) & 1)) continue;
      const h = heights(pick, rise);
      if (h && (!chosen || h.grade + h.climb / 1e5 < chosen.grade + chosen.climb / 1e5 - 1e-9))
        [chosen, over] = [h, pick];
    }
  }
  if (!chosen) {
    const [c] = met,
      names = [...blockers].slice(0, 3).join(' and ');
    const [a, b] = c ? c.passes.map((p) => named(p.track)) : [];
    const far = Math.max(...[...bases.values()].map((b) => b.solution.drift));
    if (far > 90 && crowd())
      throw new DesignError(`The track strays ${Math.round(far)} mm from the drawing on average, and then it has no room for its ramps.` + crowd());
    throw new DesignError(
      c
        ? `${a === b ? `“${a}” crosses itself` : `“${a}” crosses “${b}”`} here, so one pass has to climb about ${rises.at(-1)} mm over the other. ${names ? names[0].toUpperCase() + names.slice(1) : 'Another crossing'} ${blockers.size > 1 ? 'keep' : 'keeps'} the track level too close to it. Leave at least 1.5 m of plain track on each side of the crossing: move ${blockers.size > 1 ? 'them' : 'it'} further along, make a station shorter, or cross somewhere else.`
        : 'Two fixed heights are too close together.',
      c?.at,
    );
  }
  const { levels } = chosen;
  if (chosen.grade * 100 > tooSteep) {
    const p = chosen.where && locate(chosen.where.base, chosen.where.s % chosen.where.base.length);
    findings.push({
      level: 'error',
      text:
        chosen.grade > 1
          ? 'There is no room for a ramp here. Leave more track between the crossing and the next level stretch.'
          : `A ramp here would climb ${(chosen.grade * 100).toFixed(1)}%. Make the track between the crossings longer, or lower the upper track.`,
      at: p && [p.x, p.z],
    });
  }

  // ---- Lines between joints
  const lines: Line[] = [];
  const joints: Record<string, readonly [number, number, number]> = {};
  const names: Record<string, string> = {};
  const lineOf = new Map<string, string[]>();
  const alias = new Map<string, string>();
  const spots: Spot[] = [];
  const lowest = Math.min(...[...levels.values()].flat().map((z) => z.y));
  let startJoint = '',
    branches = 0;
  for (const base of bases.values()) {
    const { closed, length } = base,
      list = levels.get(base)!,
      n = base.atoms.length;
    const mark = closed ? rotate(base) : undefined;
    let begin = mark?.atom ?? 0;
    if (closed && !mark && list.length > 1) {
      // Without turnouts, begin on a level stretch. Extend one if no joint lies on it.
      const joint = (z: Level) => base.at.findIndex((s) => s >= z.a - 0.01 && s <= z.b + 0.01);
      const level = list.find((z) => joint(z) >= 0);
      if (level) begin = joint(level);
      else {
        begin = base.at.findIndex((s) => s > list[0].b);
        list[0].b = base.at[begin];
      }
    }
    const origin = base.at[begin],
      pose = base.poses[begin];
    const id = mark?.id ?? base.id + ' start';
    if (base.id === first.id) startJoint = id;

    // Ramps in distances from the new beginning
    const shifted = list
      .map((z) => ({ a: z.a - origin, b: z.b - origin, y: z.y }))
      .flatMap((z) => (closed && z.b <= 0.01 && z.a < 0 ? [{ ...z, a: z.a + length, b: z.b + length }] : [z]))
      .flatMap((z) =>
        closed && z.a < -0.01 && z.b > 0.01 ? [{ ...z, a: 0 }, { a: z.a + length, b: length, y: z.y }] : [z],
      )
      .sort((a, b) => a.a - b.a);
    const ramps: { a: number; b: number; rise: [number, number] }[] = [];
    shifted.forEach((z, i) => {
      const next = shifted[i + 1] ?? (closed ? { ...shifted[0], a: shifted[0].a + length } : undefined);
      if (!next || Math.abs(next.y - z.y) < 0.01 || next.a <= z.b) return;
      // The loop begins on level track. A ramp after its last level stretch belongs to the start.
      const back = z.b > length - 0.02 ? length : 0;
      ramps.push({ a: z.b - back, b: next.a - back, rise: [z.y, next.y] });
    });
    ramps.sort((p, q) => p.a - q.a);
    const heightHere = (s: number) => {
      const r = ramps.find((q) => s > q.a && s < q.b);
      if (r) return r.rise[0] + ((r.rise[1] - r.rise[0]) * (s - r.a)) / (r.b - r.a);
      const z = shifted.find((q) => s >= q.a - 1 && s <= q.b + 1) ?? shifted.findLast((q) => q.a <= s) ?? shifted[0];
      return z.y;
    };

    // One writer per track. It cuts a new line at every joint.
    type Writer = { line?: Line & { pieces: Step[] }; s: number; marks: [own: number, base: number][] };
    const writers = new Map<string, Writer>();
    const count: Record<string, number> = {};
    const w = (track: string) => {
      let o = writers.get(track);
      if (!o) writers.set(track, (o = { s: 0, marks: [] }));
      return o;
    };
    const start = (track: string, from: string, at: number) => {
      const o = w(track);
      count[track] = (count[track] ?? 0) + 1;
      const cross = !lanes.has(track);
      o.line = { id: count[track] > 1 ? track + ' ' + count[track] : track, from, to: '', pieces: [], name: cross ? 'Crossover' : named(track) };
      o.s = 0;
      o.marks = [[0, at]];
      return o.line;
    };
    const lengthOf = (step: Step) => {
      if (typeof step === 'number') return Math.abs(step) in straights ? straights[Math.abs(step)] : pieceShape(0, step)[0].length;
      return step.path === 'through' ? straights[24188] : pieceShape(0, 24224)[0].length;
    };
    const add = (track: string, step: Step, at: number) => {
      const o = w(track);
      o.line!.pieces.push(step);
      o.s += lengthOf(step);
      o.marks.push([o.s, at]);
    };
    const end = (track: string, to: string) => {
      const o = w(track),
        line = o.line;
      if (!line) return;
      o.line = undefined;
      if (!line.pieces.length) {
        // Two turnouts back to back share one joint.
        if (line.from !== to) alias.set(to, line.from);
        count[track]--;
        return;
      }
      line.to = to;
      const [from, until] = [o.marks[0][1], o.marks.at(-1)![1]];
      const local = (s: number): Along => {
        const i = Math.max(1, o.marks.findIndex((m) => m[1] >= s - 1e-6));
        const [p, q] = [o.marks[i - 1], o.marks[i]];
        const t = q[1] > p[1] ? (s - p[1]) / (q[1] - p[1]) : 0;
        return p[0] + t * (q[0] - p[0]);
      };
      const mine: Ramp[] = ramps
        .filter((r) => r.b > from + 0.5 && r.a < until - 0.5)
        .map((r) => {
          const a = local(Math.max(from, r.a)) as number,
            b = local(Math.min(until, r.b)) as number;
          const y = (v: number) => v - lowest + ground;
          return { from: a, to: b, rise: [y(r.rise[0]), y(r.rise[1])], ease: easeFor(b - a) };
        });
      if (mine.length) line.ramps = mine;
      else line.level = heightHere((from + until) / 2) - lowest + ground;
      lines.push(line);
      names[line.id] = line.name as string;
      lineOf.set(track, [...(lineOf.get(track) ?? []), line.id]);
    };
    const touch = (line: Line, last: boolean, branch: boolean) => {
      const s = (line.sleepers ??= {});
      const key = branch ? 'skip' : 'wide',
        [a, b] = s[key] ?? [0, 0],
        value = branch ? 130 : 142;
      s[key] = last ? [a, value] : [value, b];
      if (branch) line.lift ??= 0.05 + 0.006 * (branches++ % 5);
    };

    // Tracks that are there from the start
    const running = [...base.atoms[begin].ops].filter(
      ([track, ops]) => lanes.has(track) && !ops.some((op) => 'open' in op),
    );
    for (const [track] of running) {
      const joint = track === base.id ? id : track + ' start',
        p = shift(pose, lanes.get(track)!.lane * spacing);
      joints[joint] = [p.x, p.z, p.yaw / rad];
      start(track, joint, 0);
    }
    for (let k = 0; k < n; k++) {
      const atom = base.atoms[(begin + k) % n],
        at = base.at[(begin + k) % n] - origin + (begin + k >= n ? length : 0);
      for (const spot of atom.spots ?? []) {
        const s = spot.part === 'start' ? at : at + atom.length;
        const place = input.places!.find((p) => p.id === spot.id)!;
        let o = spots.find((q) => q.id === spot.id);
        if (!o) spots.push((o = { id: place.id, name: place.name ?? place.id, kind: place.kind, track: place.track, x: 0, z: 0, height: 0, degrees: 0, length: 0 }));
        const p = shift(locate(base, (s + origin) % (length + 1e-9)), lanes.get(place.track)!.lane * spacing);
        if (spot.part === 'start') Object.assign(o, { x: p.x, z: p.z, degrees: p.yaw / rad });
        else {
          o.length = Math.hypot(p.x - o.x, p.z - o.z);
          o.x = (o.x + p.x) / 2;
          o.z = (o.z + p.z) / 2;
          o.height = heightHere(s) - lowest + ground;
        }
      }
      // Turnouts first, so that the joint exists before its branch begins.
      const order = [...atom.ops].sort(([, a], [, b]) => Number('open' in a[0]) - Number('open' in b[0]));
      for (const [track, ops] of order)
        ops.forEach((op, i) => {
          const to = at + (atom.length * (i + 1)) / ops.length;
          if ('add' in op) add(track, op.add, to);
          else if ('split' in op) {
            end(track, op.split);
            const line = start(track, op.split, at);
            touch(line, false, false);
            add(track, { at: op.split, path: 'through' }, at + Math.min(188.3, atom.length));
          } else if ('join' in op) {
            touch(w(track).line!, true, false);
            add(track, { at: op.join, path: 'through', back: true }, to);
            end(track, op.join);
            start(track, op.join, to);
          } else if ('open' in op) {
            const line = start(track, op.open, at);
            touch(line, false, true);
            add(track, { at: op.open, path: 'branch' }, to);
          } else {
            touch(w(track).line!, true, true);
            add(track, { at: op.close, path: 'branch', back: true }, to);
            end(track, op.close);
          }
        });
      // A buffer stop ends a stub.
      for (const [track, ops] of atom.ops) {
        const last = ops.at(-1)!;
        if (track !== base.id && 'add' in last && last.add === 24977) end(track, track + ' stop');
      }
    }
    const table = tables.get(base.id);
    for (const track of [...writers.keys()])
      end(track, closed ? (track === base.id ? id : track + ' start') : table && track === base.id ? table.id + ':1' : track + ' stop');
    if (table) fanOut(table, locate(base, length), heightHere(length) - lowest + ground);
  }
  // The tracks around a turntable. The one that leads to it is number 1, and they count clockwise.
  function fanOut(table: TurntableDesign, end: XY, level: number) {
    const hub = advance(end, [{ length: turntable.deck / 2, curvature: 0 }], turntable.deck / 2),
      grid = turntable.step * rad,
      taken = new Set([1]),
      around: { n: number; fan: TurntableDesign['fans'][number]; pieces: number[] }[] = [];
    const drawn = tracks.get(table.track) as { points: readonly Point[] },
      moved = away(drawn.points.at(-1)!, [hub.x, hub.z]);
    if (moved > 60)
      findings.push({
        level: moved > 250 ? 'warning' : 'note',
        text:
          `“${table.name ?? table.id}” lies ${Math.round(moved)} mm from where it was drawn.` +
          (moved > 250 ? ` “${named(table.track)}” has to leave the way that trains run there, and needs room for its curves on the way to the turntable.` : ''),
        at: [hub.x, hub.z],
      });
    for (const fan of table.fans) {
      const apart = fan.apart ?? 1,
        middle = (Math.atan2(fan.towards[1] - hub.z, fan.towards[0] - hub.x) - end.yaw - Math.PI) / grid,
        first = Math.round(middle - ((fan.tracks - 1) * apart) / 2);
      // The nearest place on the grid where all of them are free
      const numbers = (off: number) => Array.from({ length: fan.tracks }, (_, i) => ((((first + off + i * apart) % 30) + 30) % 30) + 1),
        off = [0, 1, -1, 2, -2, 3, -3].find((o) => new Set(numbers(o)).size === fan.tracks && !numbers(o).some((n) => taken.has(n)));
      if (off === undefined)
        throw new DesignError(
          `“${table.name ?? table.id}” has no room for ${fan.tracks} tracks of “${named(fan.id)}” in that direction. They lie ${apart * turntable.step}° apart. Point them away from the track that leads to it, or use fewer.`,
          [hub.x, hub.z],
        );
      const at = numbers(off);
      if (Math.abs(off) > 1)
        findings.push({ level: 'note', text: `The tracks of “${named(fan.id)}” lie ${Math.abs(off) * turntable.step}° further round “${table.name ?? table.id}” than drawn, because others are in the way.`, at: [hub.x, hub.z] });
      const rest = (fan.length ?? 365) - straights[turntable.connection] - straights[24977],
        pieces = rest > 38 ? (lengthsNear(rest, 60, 1)[0]?.pieces ?? [24172]) : [];
      for (const n of at) {
        taken.add(n);
        around.push({ n, fan, pieces });
      }
      lineOf.set(fan.id, []);
    }
    // People count the tracks that are there. The one that leads to the turntable is the first.
    around
      .sort((a, b) => a.n - b.n)
      .forEach(({ n, fan, pieces }, i) => {
        const id = fan.id + ' ' + (i + 2);
        lines.push({ id, from: table.id + ':' + n, to: id + ' stop', pieces: [turntable.connection, ...pieces, 24977], name: named(fan.id) + ' ' + (i + 2), level });
        lineOf.get(fan.id)!.push(id);
      });
  }

  // ---- Order the lines so that each begins at a joint that is already placed.
  const joint = (id: string): string => (alias.has(id) ? joint(alias.get(id)!) : id);
  for (const line of lines) {
    line.from = joint(line.from);
    line.to = joint(line.to);
  }
  startJoint = joint(startJoint);
  for (const id of Object.keys(joints)) {
    if (joint(id) === id) continue;
    joints[joint(id)] ??= joints[id];
    delete joints[id];
  }
  // All tracks of a turntable are placed with its first one.
  const place = (joint: string) => (/^.+(?=:\d+$)/.exec(joint)?.[0] ?? joint);
  const placed = new Set(Object.keys(joints)),
    ordered: Line[] = [],
    rest = lines.slice();
  // The main track places the joints that others meet.
  while (rest.length) {
    const i = rest.findIndex((l) => placed.has(place(l.from)));
    if (i < 0) throw new DesignError(`“${rest[0].name}” is not connected to anything.`);
    const [line] = rest.splice(i, 1);
    placed.add(place(line.to));
    ordered.push(line);
  }

  // ---- Routes. One for the main track, and one through every other line that leads back or ends.
  const exits = (joint: string) => ordered.filter((l) => l.from === joint);
  const mainLines = new Set(lineOf.get(first.id));
  function travel(from: string, goal: (l: Line) => boolean, to?: string) {
    // Fewest changes of track, then fewest lines
    let edge: { joint: string; path: string[]; cost: number }[] = [{ joint: from, path: [], cost: 0 }];
    const seen = new Map<string, number>();
    while (edge.length) {
      edge.sort((a, b) => a.cost - b.cost);
      const here = edge.shift()!;
      if (to !== undefined && here.joint === to && here.path.length) return here.path;
      if ((seen.get(here.joint) ?? Infinity) <= here.cost && here.path.length) continue;
      if (here.path.length) seen.set(here.joint, here.cost);
      for (const line of exits(here.joint)) {
        if (here.path.includes(line.id)) continue;
        const path = [...here.path, line.id];
        if (goal(line)) return path;
        edge.push({ joint: line.to, path, cost: here.cost + (mainLines.has(line.id) ? 1 : 50) });
      }
      if (edge.length > 4000) edge = edge.slice(0, 4000);
    }
    return undefined;
  }
  const routes: Service[] = [];
  const loop = first.kind === 'loop';
  const mainPath = loop
    ? travel(startJoint, () => false, startJoint)
    : travel(startJoint, (l) => l.to === first.id + ' stop');
  if (!mainPath) throw new DesignError('The main track does not lead back to its beginning.');
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'track';
  const addRoute = (track: string, name: string, path: string[]) => {
    if (routes.some((r) => r.over.join() === path.join())) return;
    let id = slug(track);
    while (routes.some((r) => r.id === id)) id += '-2';
    routes.push({ id, name, over: path });
  };
  addRoute(first.id, named(first.id), mainPath);
  // Every route begins with the main track's first line.
  const [lead] = mainPath,
    leadEnd = ordered.find((l) => l.id === lead)!.to;
  const used = new Set(mainPath);
  for (const t of input.tracks) {
    for (const id of lineOf.get(t.id) ?? []) {
      if (used.has(id)) continue;
      const onward = travel(leadEnd, (l) => l.id === id);
      if (!onward || onward.includes(lead)) continue;
      const there = [lead, ...onward];
      const last = ordered.find((l) => l.id === id)!;
      let path: string[] | undefined = there;
      if (!last.to.endsWith(' stop')) {
        const home = loop
          ? last.to === startJoint
            ? []
            : travel(last.to, () => false, startJoint)
          : travel(last.to, (l) => l.to === first.id + ' stop');
        path = home && !home.some((l) => there.includes(l)) ? [...there, ...home] : undefined;
      }
      if (!path) continue;
      addRoute(t.id, named(t.id), path);
      for (const l of path) used.add(l);
    }
  }
  const circuits: Service[] = [];
  for (const t of input.tracks) {
    const [own1] = lineOf.get(t.id) ?? [];
    if (!own1 || t.id === first.id || (t.kind !== 'loop' && t.kind !== 'parallel')) continue;
    const path = lineOf.get(t.id)!;
    const from = ordered.find((l) => l.id === path[0])!.from;
    if (ordered.find((l) => l.id === path.at(-1))!.to === from) circuits.push({ id: slug(t.id) + '-loop', name: named(t.id), over: path });
  }
  for (const f of all) {
    if ((f.kind !== 'stub' && f.kind !== 'leave') || tables.has(f.id)) continue;
    if (!routes.some((r) => r.over.some((l) => lineOf.get(f.id)?.includes(l))))
      findings.push({ level: 'note', text: `The main train cannot reach “${named(f.id)}”.`, at: f.near });
  }

  // ---- The plan, compiled and checked
  const plan: PiecePlan = {
    system: 'maerklin-c',
    title: input.title,
    summary: input.summary ?? describe(input),
    outline: [],
    level: ground,
    joints,
    turnouts,
    lines: ordered,
    routes: routes.slice(0, 7),
    circuits,
    switching: 'anywhere',
    ...(input.turntables?.length ? { turntables: input.turntables.map(({ id, name }) => ({ id, name: name ?? 'Turntable' })) } : {}),
    start: 0,
  };
  const draft = compile({ ...plan, outline: [[0, 0], [1, 1]] });
  const box = bounds(draft);
  plan.outline = table(input, box);
  plan.start = draft.approach;
  plan.bridges = spots
    .filter((s) => s.kind === 'bridge')
    .flatMap((s) => {
      for (const line of lineOf.get(s.track) ?? []) {
        const run = draft.byId[line];
        for (let d = 0; d < run.length; d += 5) {
          const p = draft.sample(run, d);
          if (Math.hypot(p.x - s.x, p.z - s.z) > 3) continue;
          const h = p.y - deck,
            half = s.length / 2;
          return [{ line, from: d - half, to: d + half, bays: Math.max(1, Math.ceil(s.length / Math.max(30, 2 * (h - 8)))) }];
        }
      }
      return [];
    });
  const network = compile(plan);
  const passes = met.map((c, k) => {
    const [a, b] = over[k] === 0 ? c.passes : [c.passes[1], c.passes[0]];
    return { x: c.at[0], z: c.at[1], over: a.track, under: b.track, clear: 0 };
  });
  inspect(network, passes, findings, named);
  for (const { name, tracks: around, x, z } of network.turntables) {
    const { run } = around.find((t) => t.position === 1)!;
    if (run.length < waitingRoom)
      findings.push({
        level: 'warning',
        text: `The track to “${name}” is only ${Math.round(run.length)} mm long after its last turnout. A long engine that comes out has no room to wait there. Make it at least ${waitingRoom} mm.`,
        at: [x, z],
      });
  }
  // The middle of the upper track, for a bridge over another track
  for (const p of spans) {
    const k = met.reduce((best, c, i) => (best < 0 || away(c.at, p.near) < away(met[best].at, p.near) ? i : best), -1);
    if (k < 0) {
      findings.push({ level: 'warning', text: `There is no crossing for the bridge “${p.name ?? p.id}”. Compare the track with the drawing.`, at: p.near });
      continue;
    }
    const top = met[k].passes[over[k]],
      at = shift(locate(top.base, (top.a + top.b) / 2), lanes.get(top.track)!.lane * spacing);
    const height = Math.max(
      ...network.runs.flatMap((run) =>
        Array.from({ length: Math.ceil(run.length / 10) }, (_, i) => network.sample(run, i * 10))
          .filter((q) => Math.hypot(q.x - at.x, q.z - at.z) < 12)
          .map((q) => q.y),
      ),
    );
    spots.push({ id: p.id, name: p.name ?? p.id, kind: p.kind, track: top.track, x: at.x, z: at.z, height, degrees: at.yaw / rad, length: p.length ?? 300 });
  }
  for (const s of spots) {
    const asked = input.places!.find((p) => p.id === s.id)!;
    if (spans.includes(asked)) continue;
    const moved = away([s.x, s.z], asked.near),
      wanted = asked.length ?? s.length;
    const words = [
      moved > 60 && `lies ${Math.round(moved)} mm from where it was drawn, on the nearest straight rails`,
      Math.abs(s.length - wanted) > 25 && `is ${Math.round(s.length)} mm long instead of ${Math.round(wanted)}`,
    ].filter(Boolean);
    if (words.length) findings.push({ level: 'note', text: `“${s.name}” ${words.join(', and ')}.`, at: [s.x, s.z] });
  }
  const least = input.curves === 'wide' ? 515 : 0;
  for (const base of bases.values()) {
    const tightest = Math.min(...base.atoms.filter((a) => a.curve && !a.flat).map((a) => curves[Math.abs(a.curve!)][0]));
    if (tightest < least)
      findings.push({
        level: 'warning',
        text: `“${named(base.id)}” has curves of ${tightest} mm, not the wide ones of 515 mm. There is no room for them beside its stations, bridges and turnouts. Shorten those, or give the track more space.`,
      });
  }
  const drift = [...bases.values()].reduce((m, b) => Math.max(m, b.solution.drift), 0);
  if (drift > 90)
    findings.push({
      level: 'warning',
      text: `The track strays ${Math.round(drift)} mm from the drawing on average.${crowd()} Compare it with the drawing before going on.`,
    });
  return { plan, network, findings, places: spots, crossings: passes };
}
const easeFor = (length: number) => Math.min(180, length * 0.35);
const straightFor = (length: number) => {
  const hit = Object.entries(straights).find(([sku, l]) => Math.abs(l - length) < 0.05 && +sku !== 24977);
  if (!hit) throw Error('No straight of ' + length);
  return +hit[0];
};
function describe({ tracks, turntables = [] }: Design) {
  const n = (kind: string) => tracks.filter((t) => t.kind === kind).length;
  const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
  const loops = n('loop') + n('parallel'),
    side = n('siding') + n('spur') - turntables.length;
  const say = (k: number, one: string) => (words[k] ?? k) + ' ' + one + (k === 1 ? '' : 's');
  const parts = [loops ? say(loops, 'loop') : say(n('line'), 'line')];
  if (side) parts.push(say(side, 'siding').toLowerCase());
  if (turntables.length) parts.push(say(turntables.length, 'turntable').toLowerCase());
  return parts.join(', ');
}
function table(input: Design, box: ReturnType<typeof bounds>) {
  const { board } = input;
  if (board?.outline) {
    // Keep the drawn table. The checks below say where a track comes too close to its edge.
    return board.outline.map((p) => [p[0], p[1]] as const);
  }
  // Space that is left over goes to both sides.
  const span = (asked: number | undefined, low: number, high: number, before: Rim, after: Rim) => {
    const [a, b] = [before, after].map((side) => rim(input, side, asked ? edge : edge + 25));
    const used = high - low + a + b,
      spare = Math.max(0, (asked ?? Math.ceil(used / 10) * 10) - used) / 2;
    return [low - a - spare, high + b + spare];
  };
  const [left, right] = span(board?.width, box.left, box.right, 'left', 'right'),
    [back, front] = span(board?.depth, box.back, box.front, 'back', 'front');
  return [
    [left, back],
    [right, back],
    [right, front],
    [left, front],
  ] as const;
}

// Distance from a point to the table's edge. Negative outside.
export function inset(outline: PiecePlan['outline'], x: number, z: number) {
  let inside = false,
    least = Infinity;
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
    const l = (bx - ax) ** 2 + (bz - az) ** 2 || 1,
      t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l));
    least = Math.min(least, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)));
  });
  return inside ? least : -least;
}

// Measure the finished track. Nothing here trusts how it was made.
function inspect(network: Network, passes: Result['crossings'], findings: Finding[], named: (id: string) => string) {
  type Dot = { line: string; s: number; x: number; z: number; y: number; ends: [string, number][] };
  const dots: Dot[] = [];
  for (const run of network.runs)
    for (let s = 0; s <= run.length; s += 12) {
      const p = network.sample(run, s);
      dots.push({ line: run.id, s, x: p.x, z: p.z, y: p.y, ends: [[run.line.from, s], [run.line.to, run.length - s]] });
    }
  const cell = 60,
    grid = new Map<string, Dot[]>(),
    bad: { x: number; z: number; d: number; a: string; b: string }[] = [];
  // Tracks of one turntable lie close together at its pit.
  const pit = (joint: string) => network.turntables.find((t) => joint.startsWith(t.id + ':'));
  const near = (p: Dot, q: Dot) =>
    (p.line === q.line && Math.abs(p.s - q.s) < 300) ||
    p.ends.some(([j, d]) => q.ends.some(([k, e]) => (j === k && d + e < 760 && d < 400 && e < 400) || (d < 200 && e < 200 && !!pit(j) && pit(j) === pit(k))));
  for (const q of dots) {
    const i = Math.floor(q.x / cell),
      j = Math.floor(q.z / cell);
    for (let di = -1; di < 2; di++)
      for (let dj = -1; dj < 2; dj++)
        for (const p of grid.get(i + di + ',' + (j + dj)) ?? []) {
          const d = Math.hypot(p.x - q.x, p.z - q.z);
          if (d > 58 || near(p, q)) continue;
          const clear = Math.abs(p.y - q.y) - deck;
          const pass = passes.find((c) => Math.hypot(c.x - q.x, c.z - q.z) < 260);
          if (pass && d < 14) pass.clear = pass.clear ? Math.min(pass.clear, clear) : clear;
          if (clear >= clearHeight - 0.5) continue;
          const same = bad.find((b) => Math.hypot(b.x - q.x, b.z - q.z) < 300);
          if (same) same.d = Math.min(same.d, clear);
          else bad.push({ x: q.x, z: q.z, d: clear, a: p.line, b: q.line });
        }
    const key = i + ',' + j,
      list = grid.get(key);
    if (list) list.push(q);
    else grid.set(key, [q]);
  }
  const plain = (line: string) => named(line.replace(/ \d+$/, ''));
  // Lines that lie on top of each other meet in many places. Say it once.
  const told = new Set<string>();
  for (const b of bad) {
    const pair = [plain(b.a), plain(b.b)].sort().join('|');
    if (b.d < 0 && told.has(pair)) continue;
    if (b.d < 0) told.add(pair);
    findings.push({
      level: 'error',
      text:
        b.d < 0
          ? `“${plain(b.a)}” and “${plain(b.b)}” run into each other here. Move them at least 60 mm apart, or let one pass over the other.`
          : `Only ${Math.round(b.d)} mm of clear height here. A train needs ${clearHeight} mm above the rail.`,
      at: [b.x, b.z],
    });
  }
  for (const t of network.turntables) {
    const hit = dots.find(
      (p) =>
        Math.hypot(p.x - t.x, p.z - t.z) < turntable.pit / 2 + 40 &&
        p.y - t.y - deck < clearHeight &&
        !p.ends.some(([j, d]) => pit(j) === t && d < 100),
    );
    if (hit)
      findings.push({ level: 'error', text: `“${plain(hit.line)}” runs through “${t.name}” here. Keep other tracks at least 200 mm from the middle of a turntable.`, at: [hit.x, hit.z] });
  }
  let worst = Infinity,
    where: { x: number; z: number } | undefined;
  for (const p of [...dots, ...network.turntables.map((t) => ({ x: t.x, z: t.z, pit: turntable.pit / 2 }))]) {
    const d = inset(network.outline, p.x, p.z) - ('pit' in p ? p.pit : 0);
    if (d < worst) [worst, where] = [d, p];
  }
  if (worst < edge - 12)
    findings.push({
      level: worst < 27 ? 'error' : 'warning',
      text:
        worst < 0
          ? 'The track leaves the table here.'
          : `The track comes within ${Math.round(worst)} mm of the table’s edge here. ${edge} mm is safer.`,
      at: where && [where.x, where.z],
    });
  const grade = 100 * steepestGrade(network);
  if (grade > steep && grade <= tooSteep)
    findings.push({
      level: 'warning',
      text: `The steepest ramp is ${grade.toFixed(1)}%. Long trains may slip. Aim for ${steep}% or less.`,
    });
  if (network.capacity < 900)
    findings.push({
      level: 'warning',
      text: `Only a ${Math.max(0, Math.round(network.capacity))} mm train fits between the turnouts, about ${Math.max(0, Math.floor(network.capacity / 230))} cars. Leave a longer stretch without turnouts on the main track.`,
    });
}
