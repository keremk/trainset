// The finished track as scenery sees it: in metres, with 0, 0 in the middle of the table
// and y = 0 at its top.
import type { PiecePlan } from '../project/format.ts';
import type { Spot } from '../track/design.ts';
import { unit, type RailPoint } from '../track/network.ts';
import { trackOf } from '../track/running.ts';

export interface OnTrack {
  x: number;
  // Top of the rail
  y: number;
  z: number;
  // The rotation.y of a model whose +x end points along the track
  turn: number;
  // Direction of travel
  dx: number;
  dz: number;
  slope: number;
}
export interface TrackLine {
  id: string;
  name: string;
  length: number;
  closed: boolean;
  at: (metres: number) => OnTrack;
  // A point next to the track. Positive is on the right in the direction of travel.
  beside: (metres: number, offset: number) => OnTrack;
}
export interface Place {
  id: string;
  name: string;
  kind: 'station' | 'bridge';
  x: number;
  y: number;
  z: number;
  turn: number;
  length: number;
  dx: number;
  dz: number;
  // Free space between this track and the next one or the table's edge, on each side
  room: { left: number; right: number };
}
export interface Nearest {
  distance: number;
  x: number;
  y: number;
  z: number;
  line: string;
  at: number;
}

export function readTrack(plan: PiecePlan, spots: Spot[]) {
  const track = trackOf(plan),
    { center, extent } = track;
  const point = (p: RailPoint): OnTrack => ({
    x: (p.x - center.x) * unit,
    y: p.y * unit,
    z: (p.z - center.z) * unit,
    turn: -p.yaw,
    dx: Math.cos(p.yaw),
    dz: Math.sin(p.yaw),
    slope: p.grade,
  });
  const beside = (p: OnTrack, offset: number): OnTrack => ({
    ...p,
    x: p.x - p.dz * offset,
    z: p.z + p.dx * offset,
  });
  const line = (id: string, name: string, length: number, closed: boolean, sample: (mm: number) => RailPoint) => {
    const at = (metres: number) => {
      const total = length * unit;
      const s = closed ? ((metres % total) + total) % total : Math.min(total, Math.max(0, metres));
      return point(sample(s / unit));
    };
    return { id, name, length: length * unit, closed, at, beside: (s: number, off: number) => beside(at(s), off) };
  };
  // Every stretch of track once, and the ways a train can go round.
  const lines: TrackLine[] = track.runs.map((run) =>
    line(run.id, typeof run.line.name === 'string' ? run.line.name : run.id, run.length, false, (s) => track.sample(run, s)),
  );
  const routes: TrackLine[] = [...track.routes, ...track.circuits].map((service) => {
    const route = track.route(service.id);
    return line(service.id, service.name, route.length, route.closed, (s) => route.at(s));
  });

  // Rail centres every half metre, sorted into squares for quick look-ups. Scattering plants asks
  // for the nearest one more than a million times.
  const step = 0.5,
    square = 4;
  const dots: (Nearest & { dx: number; dz: number; run: number })[] = [];
  lines.forEach((l, run) => {
    const n = Math.max(1, Math.ceil(l.length / step));
    for (let i = 0; i <= n; i++) {
      const s = (l.length * i) / n,
        p = l.at(s);
      dots.push({ x: p.x, y: p.y, z: p.z, dx: p.dx, dz: p.dz, distance: 0, line: l.id, at: s, run });
    }
  });
  const from = { x: Infinity, z: Infinity },
    to = { x: -Infinity, z: -Infinity };
  for (const { x, z } of dots) {
    from.x = Math.min(from.x, x);
    from.z = Math.min(from.z, z);
    to.x = Math.max(to.x, x);
    to.z = Math.max(to.z, z);
  }
  const across = Math.floor((to.x - from.x) / square) + 1,
    down = Math.floor((to.z - from.z) / square) + 1;
  // A wide gap between two lines shouldn't allocate a grid full of empty squares.
  const squares: number[][] = [];
  dots.forEach((p, i) => {
    const cell = Math.floor((p.z - from.z) / square) * across + Math.floor((p.x - from.x) / square);
    (squares[cell] ??= []).push(i);
  });
  const low = (v: number) => Math.max(0, Math.floor(v / square)),
    high = (v: number, n: number) => Math.min(n - 1, Math.floor(v / square));
  function around(x: number, z: number, reach: number, visit: (dot: (typeof dots)[number], distance: number) => void) {
    const u = x - from.x,
      v = z - from.z,
      right = high(u + reach, across),
      front = high(v + reach, down);
    for (let j = low(v - reach); j <= front; j++)
      for (let i = low(u - reach); i <= right; i++)
        for (const k of squares[j * across + i] ?? []) {
          const dot = dots[k],
            d = (dot.x - x) ** 2 + (dot.z - z) ** 2;
          if (d <= reach * reach) visit(dot, Math.sqrt(d));
        }
  }
  // Copies nothing until it knows the answer
  function near(x: number, z: number, reach = 400): Nearest | undefined {
    const u = x - from.x,
      v = z - from.z,
      a = Math.floor(u / square),
      b = Math.floor(v / square);
    let best = -1,
      far = reach * reach;
    const look = (i: number, j: number) => {
      if (i < 0 || j < 0 || i >= across || j >= down) return;
      // Skip a square whose nearest corner is farther away than what is known.
      const du = i < a ? u - (i + 1) * square : i > a ? i * square - u : 0,
        dv = j < b ? v - (j + 1) * square : j > b ? j * square - v : 0;
      if (du * du + dv * dv > far) return;
      for (const k of squares[j * across + i] ?? []) {
        const d = (dots[k].x - x) ** 2 + (dots[k].z - z) ** 2;
        if (d < far || (d === far && (best < 0 || k < best))) [best, far] = [k, d];
      }
    };
    look(a, b);
    // Then ring after ring, until the next one is too far away. Skip rings that lie beside the railway.
    const first = Math.max(1, -a, -b, a - across + 1, b - down + 1),
      last = Math.max(a, across - 1 - a, b, down - 1 - b);
    for (let n = first; n <= last && ((n - 1) * square) ** 2 <= far; n++) {
      for (let i = a - n; i <= a + n; i++) {
        look(i, b - n);
        look(i, b + n);
      }
      for (let j = b - n + 1; j < b + n; j++) {
        look(a - n, j);
        look(a + n, j);
      }
    }
    return best < 0 ? undefined : { ...dots[best], distance: Math.sqrt(far) };
  }
  const outline = track.outline.map(
    ([x, z]) => [(x - center.x) * unit, (z - center.z) * unit] as [number, number],
  );
  // Signed distance to the table's edge, positive inside
  function edge(x: number, z: number) {
    let d = Infinity,
      inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [ax, az] = outline[i],
        [bx, bz] = outline[j];
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
      const u = bx - ax,
        v = bz - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * u + (z - az) * v) / (u * u + v * v)));
      d = Math.min(d, (ax + u * t - x) ** 2 + (az + v * t - z) ** 2);
    }
    return inside ? Math.sqrt(d) : -Math.sqrt(d);
  }
  const places: Place[] = spots.map((spot) => {
    const a = (spot.degrees * Math.PI) / 180,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const x = (spot.x - center.x) * unit,
      z = (spot.z - center.z) * unit;
    const length = Math.min(spot.length, Math.hypot(track.box.right - track.box.left, track.box.front - track.box.back)) * unit;
    const free = (side: number) => {
      let room = 200;
      for (let s = -length / 2; s <= length / 2; s += 2) {
        const px = x + dx * s,
          pz = z + dz * s;
        around(px, pz, 40, (dot) => {
          const across = ((dot.z - pz) * dx - (dot.x - px) * dz) * side,
            along = (dot.x - px) * dx + (dot.z - pz) * dz;
          if (Math.abs(along) < 1 && across > 1.5) room = Math.min(room, across);
        });
        for (let r = 1; r < room; r++)
          if (edge(px - dz * side * r, pz + dx * side * r) < 0.5) room = Math.min(room, r);
      }
      return Math.round(room * 10) / 10;
    };
    return {
      id: spot.id,
      name: spot.name,
      kind: spot.kind,
      x,
      y: spot.height * unit,
      z,
      turn: -a,
      length,
      dx,
      dz,
      room: { left: free(-1), right: free(1) },
    };
  });
  return { lines, routes, places, near, around, outline, edge, half: extent, bridges: track.bridges };
}
export type TrackView = ReturnType<typeof readTrack>;
