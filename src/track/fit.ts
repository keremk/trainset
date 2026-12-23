// Turn a rough outline into C Track pieces that meet. The outline's corners become arcs of
// catalog curves and its sides become straights. Headings are multiples of 7.5°, so only the
// lengths of the straights decide whether the ends meet. Search those for the best match.
import { curves, straights } from './parts.ts';

export type Point = readonly [x: number, z: number];
export interface Pose {
  x: number;
  z: number;
  // Degrees
  yaw: number;
}
export interface Fit {
  start: Pose;
  // Curves are signed. The free straights of a side lie before, between and after its reserves.
  sides: { turn: number[]; gaps: number[][]; length: number; heading: number }[];
  gap: number;
  // Mean distance to the outline
  drift: number;
  tightest: number;
}
const rad = Math.PI / 180;
// Between the centres of neighbouring tracks: the step from one radius to the next, and what
// a turnout with its counter curve makes.
export const spacing = 77.5;

// ---- Straights. Prefer few pieces, and those also sold in small packs.
const effort: Record<number, number> = {
  24360: 1,
  24188: 1,
  24172: 1,
  24236: 1.9,
  24229: 2,
  24094: 1.9,
  24077: 1.9,
  24064: 2,
  24071: 2,
};
type Sum = { length: number; pieces: number[]; cost: number };
let table: Sum[] | undefined;
// Every length up to 1.3 m that at most five pieces can make, in tenths of a millimetre.
function sums() {
  if (table) return table;
  const best = new Map<number, Sum>([[0, { length: 0, pieces: [], cost: 0 }]]);
  let layer = [...best.values()];
  for (let n = 0; n < 5; n++) {
    const next: Sum[] = [];
    for (const { length, pieces, cost } of layer)
      for (const [sku, each] of Object.entries(effort)) {
        // Sorted order avoids repeats.
        if (pieces.length && +sku > pieces.at(-1)!) continue;
        const sum = {
          length: length + straights[+sku],
          pieces: [...pieces, +sku],
          cost: cost + each + (pieces.includes(+sku) || each === 1 ? 0 : 0.8),
        };
        const key = Math.round(sum.length * 10),
          old = best.get(key);
        if (key > 13000 || (old && old.cost <= sum.cost)) continue;
        best.set(key, sum);
        next.push(sum);
      }
    layer = next;
  }
  return (table = [...best.values()].sort((a, b) => a.length - b.length));
}
// Lengths near a target. Whole 360 mm pieces cover the rest of a long side.
export function lengthsNear(target: number, window: number, limit: number): Sum[] {
  const base = Math.max(0, Math.floor((target - 700) / 360));
  const list = sums(),
    rest = target - base * 360;
  let lo = 0,
    hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].length < rest - window) lo = mid + 1;
    else hi = mid;
  }
  const found: (Sum & { rank: number })[] = [];
  for (let i = lo; i < list.length && list[i].length <= rest + window; i++) {
    const { length, pieces, cost } = list[i];
    found.push({
      length: length + base * 360,
      pieces: [...Array(base).fill(24360), ...pieces],
      cost: cost + base,
      rank: cost + Math.abs(length - rest) / 18,
    });
  }
  found.sort((a, b) => a.rank - b.rank);
  return found.slice(0, limit);
}

// The connector solves designs from anyone, and a Worker's clock stands still while it computes.
// So count the combinations instead. design() sets how many one design may use.
export class Exhausted extends Error {}
export const budget = { left: Infinity };
const spend = (amount: number) => {
  if ((budget.left -= amount) < 0) throw new Exhausted();
};

// ---- Curves
const byRadius = new Map<number, [sku: number, degrees: number][]>();
for (const [sku, [radius, degrees]] of Object.entries(curves)) {
  // Counter curves of turnouts and the very wide 12.1° curve do not fit the 7.5° grid.
  if (degrees % 7.5) continue;
  const list = byRadius.get(radius) ?? [];
  list.push([+sku, degrees]);
  list.sort((a, b) => b[1] - a[1]);
  byRadius.set(radius, list);
}
export function bend(radius: number, degrees: number) {
  const pieces: number[] = [];
  let rest = Math.abs(degrees);
  for (const [sku, each] of byRadius.get(radius) ?? [])
    while (rest > each - 0.01) {
      pieces.push(sku * Math.sign(degrees));
      rest -= each;
    }
  return rest < 0.01 ? pieces : undefined;
}

const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const headingOf = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]) / rad;
const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Drop points that hardly change the direction, and draw a sharp hairpin as two corners.
export function tidy(input: readonly Point[], closed: boolean, most = 12): Point[] {
  let points = input.filter((p, i) => !i || distance(p, input[i - 1]) > 25);
  if (closed && points.length > 1 && distance(points[0], points.at(-1)!) < 25) points = points.slice(0, -1);
  for (let tolerance = 14; ; tolerance *= 1.35) {
    for (let again = true; again; ) {
      again = false;
      let weakest = -1,
        least = tolerance;
      points.forEach((p, i) => {
        if (!closed && (!i || i === points.length - 1)) return;
        const n = points.length,
          a = points[(i + n - 1) % n],
          b = points[(i + 1) % n],
          span = distance(a, b);
        // There and back again: as far off as it goes out
        const off =
          span < 1
            ? distance(a, p)
            : Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / span;
        if (off < least) {
          least = off;
          weakest = i;
        }
      });
      if (weakest >= 0 && points.length > (closed ? 3 : 2)) {
        points = points.filter((_, i) => i !== weakest);
        again = true;
      }
    }
    if (points.length <= most) break;
  }
  const n = points.length;
  return points.flatMap((p, i) => {
    if (!closed && (!i || i === n - 1)) return [p];
    const a = points[(i + n - 1) % n],
      b = points[(i + 1) % n];
    const h = headingOf(a, p),
      turn = wrap(headingOf(p, b) - h);
    if (Math.abs(turn) <= 130) return [p];
    // Step sideways so the two halves of the bend have room.
    const side = Math.sign(turn) * 300,
      x = -Math.sin(h * rad) * side,
      z = Math.cos(h * rad) * side;
    return [
      [p[0] - x / 2, p[1] - z / 2] as Point,
      [p[0] + x / 2, p[1] + z / 2] as Point,
    ];
  });
}

export interface Reserve {
  // Near which point of the outline, and how much straight track it needs in one stretch
  near: Point;
  need: number;
}
export interface Request {
  outline: readonly Point[];
  closed: boolean;
  // Radii allowed, widest first
  radii: readonly number[];
  // Tracks beside this one, as steps to the right. Their curves must exist as well.
  lanes?: readonly number[];
  reserve?: readonly Reserve[];
  // Fixed ends of a line that joins others. Headings are on the 7.5° grid.
  from?: Pose;
  to?: Pose;
}
interface Leg {
  heading: number;
  want: number;
  need: number;
  // Reserves in order along this side
  reserves: { index: number; need: number; share: number }[];
}
export interface Solution extends Fit {
  // Which side each reserve ended up on, and its order there
  placed: { side: number; order: number }[];
  score: number;
}

// Position of a point along a segment, and its distance
function project(p: Point, a: Point, b: Point) {
  const l = distance(a, b) || 1,
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l));
  return { t, d: Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1])) };
}

export function walk(start: Pose, sides: Fit['sides'], step = 40): Point[] {
  let { x, z } = start,
    yaw = start.yaw * rad;
  const out: Point[] = [[x, z]];
  for (const side of sides) {
    for (const code of side.turn) {
      const [r, degrees] = curves[Math.abs(code)],
        s = Math.sign(code),
        n = Math.ceil((r * degrees * rad) / step);
      for (let i = 0; i < n; i++) {
        const end = yaw + (s * degrees * rad) / n;
        x += s * r * (Math.sin(end) - Math.sin(yaw));
        z += s * r * (Math.cos(yaw) - Math.cos(end));
        yaw = end;
        out.push([x, z]);
      }
    }
    const n = Math.ceil(side.length / step);
    for (let i = 0; i < n; i++) {
      x += (side.length / n) * Math.cos(yaw);
      z += (side.length / n) * Math.sin(yaw);
      out.push([x, z]);
    }
  }
  return out;
}

function attempt(request: Request, points: Point[], snap: number, radii: readonly number[]): Solution[] {
  const { closed, from, to } = request;
  const n = points.length,
    count = closed ? n : n - 1;
  // Round each side's heading on its own. The turns then always add up.
  const raw: Leg[] = Array.from({ length: count }, (_, i) => {
    const a = points[i],
      b = points[(i + 1) % n];
    return { heading: Math.round(headingOf(a, b) / snap) * snap, want: distance(a, b), need: 0, reserves: [] };
  });
  (request.reserve ?? []).forEach(({ near, need }, index) => {
    let side = 0,
      best = Infinity,
      share = 0.5;
    raw.forEach((leg, i) => {
      const { t, d } = project(near, points[i], points[(i + 1) % n]);
      // A side that is too short can grow, but would pull the outline out of shape.
      const cost = d + Math.max(0, need - leg.want) * 0.5;
      if (cost < best) [best, side, share] = [cost, i, t];
    });
    raw[side].reserves.push({ index, need, share });
  });
  // Neighbouring sides with one heading are one side.
  const legs: Leg[] = [];
  for (const leg of raw) {
    const last = legs.at(-1);
    if (last && !wrap(last.heading - leg.heading)) join(last, leg);
    else legs.push(leg);
  }
  if (closed && legs.length > 1 && !wrap(legs[0].heading - legs.at(-1)!.heading)) {
    const last = legs.pop()!;
    join(last, legs[0]);
    legs[0] = last;
  }
  function join(a: Leg, b: Leg) {
    const total = a.want + b.want || 1;
    a.reserves = [
      ...a.reserves.map((r) => ({ ...r, share: (r.share * a.want) / total })),
      ...b.reserves.map((r) => ({ ...r, share: (a.want + r.share * b.want) / total })),
    ];
    a.want = total;
  }
  for (const leg of legs) {
    leg.reserves.sort((a, b) => a.share - b.share);
    leg.need = leg.reserves.reduce((s, r) => s + r.need, 0);
  }
  const m = legs.length;
  if (closed && m < 2) return [];
  // The turn before each side. A line with fixed ends also turns into its last heading.
  const first = from ? from.yaw : closed ? legs[m - 1].heading : legs[0].heading;
  const turns = legs.map((leg, i) => wrap(leg.heading - (i ? legs[i - 1].heading : first)));
  const tail = to ? wrap(to.yaw - legs[m - 1].heading) : 0;
  if (turns.some((t) => Math.abs(t) > 179) || Math.abs(tail) > 179) return [];

  // Use the widest curve that leaves room for the sides.
  const usable = (turn: number) =>
    radii.filter(
      (r) =>
        !turn ||
        (bend(r, turn) &&
          (request.lanes ?? []).every((lane) => bend(r - Math.sign(turn) * lane * spacing, turn))),
    );
  const pick = turns.map((t) => usable(t)[0]);
  const last = usable(tail)[0];
  if (pick.some((r) => !r) || !last) return [];
  const tangent = (r: number, turn: number) => r * Math.abs(Math.tan((Math.min(150, Math.abs(turn)) * rad) / 2));
  const room = (i: number) => {
    const next = i + 1 < m ? i + 1 : closed ? 0 : -1;
    const after = next < 0 ? tangent(last, tail) : tangent(pick[next], turns[next]);
    return legs[i].want - tangent(pick[i], turns[i]) - after;
  };
  for (let guard = 0; guard < 60; guard++) {
    let worst = -1,
      least = -1;
    for (let i = 0; i < m; i++) {
      const spare = room(i) - legs[i].need;
      if (spare < least) [least, worst] = [spare, i];
    }
    if (worst < 0) break;
    const next = (worst + 1) % m;
    const options = [worst, next].filter((i) => turns[i] && usable(turns[i]).indexOf(pick[i]) + 1 < usable(turns[i]).length);
    if (!options.length) break;
    const i = options.sort((a, b) => tangent(pick[b], turns[b]) - tangent(pick[a], turns[a]))[0];
    pick[i] = usable(turns[i])[usable(turns[i]).indexOf(pick[i]) + 1];
  }

  // The arcs move the end by a fixed amount. The sides have to supply the rest.
  let ax = 0,
    az = 0;
  const arc = (r: number, a: number, turn: number) => {
    const s = Math.sign(turn),
      b = (a + turn) * rad;
    ax += s * r * (Math.sin(b) - Math.sin(a * rad));
    az += s * r * (Math.cos(a * rad) - Math.cos(b));
  };
  legs.forEach((leg, i) => turns[i] && arc(pick[i], leg.heading - turns[i], turns[i]));
  if (tail) arc(last, legs[m - 1].heading, tail);
  const u = legs.map((leg) => [Math.cos(leg.heading * rad), Math.sin(leg.heading * rad)] as const);
  const fixedEnd = closed || !!to;
  const gx = (to && from ? to.x - from.x : 0) - ax,
    gz = (to && from ? to.z - from.z : 0) - az;
  const want = legs.map((leg, i) => Math.max(leg.need, room(i)));
  if (fixedEnd) {
    // Stretch the sides as little as possible so that they nearly meet.
    const held = legs.map(() => false),
      ideal = want.slice(),
      give = want.map((w) => w + 150);
    for (let pass = 0; pass <= m; pass++) {
      let xx = 1e-9,
        xz = 0,
        zz = 1e-9,
        ex = gx,
        ez = gz;
      u.forEach(([x, z], i) => {
        const w = held[i] ? want[i] : ideal[i];
        ex -= w * x;
        ez -= w * z;
        if (held[i]) return;
        xx += give[i] * x * x;
        xz += give[i] * x * z;
        zz += give[i] * z * z;
      });
      const det = xx * zz - xz * xz;
      if (Math.abs(det) < 1e-3) return [];
      const a = (zz * ex - xz * ez) / det,
        b = (xx * ez - xz * ex) / det;
      let clamped = false;
      u.forEach(([x, z], i) => {
        if (held[i]) return;
        want[i] = ideal[i] + give[i] * (a * x + b * z);
        if (want[i] < legs[i].need - 0.01) {
          want[i] = legs[i].need;
          held[i] = clamped = true;
        }
      });
      if (!clamped) break;
    }
    const mx = u.reduce((s, [x], i) => s + x * want[i], 0) - gx,
      mz = u.reduce((s, [, z], i) => s + z * want[i], 0) - gz;
    if (Math.hypot(mx, mz) > 60) return [];
  }

  type Choice = { x: number; z: number; cost: number; at: number[] };
  const half = Math.ceil(m / 2),
    most = Math.max(4, Math.min(400, Math.floor(36000 ** (1 / half))));
  let picks: { choice: number[]; gap: number; cost: number }[] = [];
  let options: Sum[][] = [];
  for (const window of fixedEnd ? [70, 160] : [60]) {
    options = legs.map((leg, i) =>
      lengthsNear(want[i] - leg.need, window, fixedEnd ? most : 1),
    );
    if (options.some((o) => !o.length)) continue;
    if (!fixedEnd) {
      picks = [{ choice: legs.map(() => 0), gap: 0, cost: options.reduce((s, o) => s + o[0].cost, 0) }];
      break;
    }
    const spread = (a: number, b: number) => {
      let out: Choice[] = [{ x: 0, z: 0, cost: 0, at: [] }];
      for (let i = a; i < b; i++) {
        const next: Choice[] = [];
        for (const c of out)
          options[i].forEach((o, k) => {
            const l = o.length + legs[i].need;
            next.push({
              x: c.x + l * u[i][0],
              z: c.z + l * u[i][1],
              cost: c.cost + o.cost + Math.abs(l - want[i]) / 18,
              at: [...c.at, k],
            });
          });
        out = next;
        spend(out.length);
      }
      return out;
    };
    const near = spread(0, half),
      far = spread(half, m),
      grid = new Map<number, Choice[]>(),
      cell = 0.6,
      key = (i: number, j: number) => i * 1048583 + j;
    for (const b of far) {
      const k = key(Math.round((gx - b.x) / cell), Math.round((gz - b.z) / cell)),
        list = grid.get(k);
      if (list) list.push(b);
      else grid.set(k, [b]);
    }
    let ceiling = Infinity;
    for (const a of near) {
      const i = Math.round(a.x / cell),
        j = Math.round(a.z / cell);
      for (let di = -1; di < 2; di++)
        for (let dj = -1; dj < 2; dj++) {
          const list = grid.get(key(i + di, j + dj));
          if (!list) continue;
          spend(list.length);
          for (const b of list) {
            const least = a.cost + b.cost;
            if (least > ceiling + 4) continue;
            const gap = Math.hypot(a.x + b.x - gx, a.z + b.z - gz);
            if (gap > cell) continue;
            const cost = least + gap * 3;
            if (cost > ceiling + 4) continue;
            ceiling = Math.min(ceiling, cost);
            picks.push({ choice: [...a.at, ...b.at], gap, cost });
          }
        }
    }
    if (picks.length) break;
  }
  if (!picks.length) return [];
  picks.sort((a, b) => a.cost - b.cost);

  return picks.slice(0, 6).map(({ choice, gap, cost }) => {
    const sides: Fit['sides'] = legs.map((leg, i) => {
      const free = [...options[i][choice[i]].pieces].sort((a, b) => straights[b] - straights[a]);
      const length = free.reduce((s, sku) => s + straights[sku], 0);
      // Share the free pieces between the gaps, so that everything sits about where it was drawn.
      const total = length + leg.need,
        gaps: number[][] = [[], ...leg.reserves.map(() => [])];
      let edge = 0;
      const missing = leg.reserves.map(({ share, need }) => {
        const from = share * total - need / 2,
          gap = Math.max(0, from - edge);
        edge = Math.max(edge, from) + need;
        return gap;
      });
      missing.push(Math.max(0, total - edge));
      for (const sku of free) {
        const k = missing.indexOf(Math.max(...missing));
        gaps[k].push(sku);
        missing[k] -= straights[sku];
      }
      return {
        turn: bend(pick[i], turns[i]) ?? [],
        gaps,
        length: length + leg.need,
        heading: leg.heading,
      };
    });
    if (tail) sides.push({ turn: bend(last, tail)!, gaps: [[]], length: 0, heading: to!.yaw });
    // Place the result where it covers the outline best.
    let start: Pose = from ?? { x: 0, z: 0, yaw: first };
    const track = walk(start, sides);
    const ring = closed ? [...points, points[0]] : points;
    const nearest = (p: Point) => {
      let best = Infinity,
        at: Point = p;
      for (let i = 1; i < ring.length; i++) {
        const { t, d } = project(p, ring[i - 1], ring[i]);
        if (d < best) {
          best = d;
          at = [
            ring[i - 1][0] + t * (ring[i][0] - ring[i - 1][0]),
            ring[i - 1][1] + t * (ring[i][1] - ring[i - 1][1]),
          ];
        }
      }
      return { at, d: best };
    };
    let dx = 0,
      dz = 0,
      drift = 0;
    if (!from) {
      const middle = (list: readonly Point[]) => {
        const x = list.map((p) => p[0]),
          z = list.map((p) => p[1]);
        return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2];
      };
      const a = middle(points),
        b = middle(track);
      dx = a[0] - b[0];
      dz = a[1] - b[1];
      for (let k = 0; k < 12; k++) {
        let sx = 0,
          sz = 0;
        for (const p of track) {
          const q = nearest([p[0] + dx, p[1] + dz]);
          sx += q.at[0] - p[0] - dx;
          sz += q.at[1] - p[1] - dz;
        }
        dx += sx / track.length;
        dz += sz / track.length;
      }
      start = { x: dx, z: dz, yaw: first };
    }
    for (const p of track) drift += nearest([p[0] + dx, p[1] + dz]).d;
    drift /= track.length;
    const tightest = Math.min(Infinity, ...pick.filter((_, i) => turns[i]), ...(tail ? [last] : []));
    const placed: Solution['placed'] = [];
    legs.forEach((leg, side) => leg.reserves.forEach((r, order) => (placed[r.index] = { side, order })));
    return { start, sides, gap, drift, tightest, placed, score: cost + drift / 5 };
  });
}

// Straights that two shorter ones replace exactly
const halves: Record<number, [number, number]> = { 24360: [24188, 24172], 24172: [24094, 24077] };
function along({ x, z, yaw }: Pose, code: number): Pose {
  const [r, degrees] = curves[Math.abs(code)],
    s = Math.sign(code),
    end = yaw + s * degrees;
  return {
    x: x + s * r * (Math.sin(end * rad) - Math.sin(yaw * rad)),
    z: z + s * r * (Math.cos(yaw * rad) - Math.cos(end * rad)),
    yaw: end,
  };
}
// Now that the track has its place, move the free straights between the gaps of each side until
// stations, bridges and turnouts lie where they were drawn.
export function settle(solution: Solution, reserve: readonly Reserve[]): Solution {
  let at: Pose = solution.start;
  const sides = solution.sides.map((side, i) => {
    for (const code of side.turn) at = along(at, code);
    const begin = at,
      [ux, uz] = [Math.cos(side.heading * rad), Math.sin(side.heading * rad)];
    at = { x: at.x + ux * side.length, z: at.z + uz * side.length, yaw: at.yaw };
    const mine = reserve
      .map((r, k) => ({ ...r, ...solution.placed[k] }))
      .filter((r) => r.side === i)
      .sort((a, b) => a.order - b.order);
    if (!mine.length) return side;
    const aims = mine.map((r) => (r.near[0] - begin.x) * ux + (r.near[1] - begin.z) * uz);
    const off = (gaps: readonly number[][]) => {
      let s = 0,
        sum = 0;
      mine.forEach((r, k) => {
        s += gaps[k].reduce((t, sku) => t + straights[sku], 0);
        sum += Math.abs(s + r.need / 2 - aims[k]);
        s += r.need;
      });
      return sum;
    };
    let gaps = side.gaps.map((g) => g.slice()),
      best = off(gaps);
    const consider = (next: number[][], price = 0) => {
      const o = off(next) + price;
      if (o < best - 1) [gaps, best] = [next, o];
    };
    for (let round = 0; round < 24; round++) {
      const from = gaps,
        before = best;
      const change = (edit: (g: number[][]) => void, price?: number) => {
        const next = from.map((g) => g.slice());
        edit(next);
        consider(next, price);
      };
      from.forEach((list, a) =>
        list.forEach((sku, i) =>
          from.forEach((other, b) => {
            if (a === b) return;
            change((g) => g[b].push(...g[a].splice(i, 1)));
            other.forEach((_, j) => b > a && change((g) => ([g[a][i], g[b][j]] = [g[b][j], g[a][i]])));
            // One more rail joint has to be worth it.
            for (const [stay, go] of halves[sku] ? [halves[sku], [...halves[sku]].reverse()] : [])
              change((g) => {
                g[a][i] = stay;
                g[b].push(go);
              }, 45);
          }),
        ),
      );
      if (best > before - 1) break;
      best = off(gaps);
    }
    return { ...side, gaps: gaps.map((g) => g.sort((a, b) => straights[b] - straights[a])) };
  });
  return { ...solution, sides };
}

// Best first. Wide curves and coarse angles look calmest, so they get a small head start.
export function fit(request: Request): Solution[] {
  const all: Solution[] = [];
  for (const most of [12, 8]) {
    const points = tidy(request.outline, request.closed, most);
    if (points.length < (request.closed ? 3 : 2)) continue;
    for (const snap of [30, 15, 7.5])
      for (let skip = 0; skip < request.radii.length; skip++) {
        const found = attempt(request, points, snap, request.radii.slice(skip));
        for (const s of found) s.score += (snap === 30 ? 0 : snap === 15 ? 1 : 2) + skip * 1.5;
        all.push(...found);
      }
    if (all.length) break;
  }
  return all.sort((a, b) => a.score - b.score);
}
