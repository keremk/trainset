// Camera work for any track: which side to follow the train from, and how high the camera
// must go so that hills and buildings don't hide it. Everything depends on the train's
// place only, so the shot is the same forwards, backwards and at a stop.
import { PI, clamp, smooth } from '../math.ts';
import { tableTop } from '../project/draft.ts';
import type { Trunk } from '../box/wire.ts';
import { catalog } from '../railway/catalog.ts';
import type { Copy } from '../railway/layout.ts';
import type { Route, Track } from '../track/network.ts';
import { placed, unit } from '../track/running.ts';
import { footprint } from '../world/plots.ts';

const radians = PI / 180;
export class Skyline {
  // One height per square metre: the land with its buildings, and that with trees
  private land: Float32Array;
  private solid: Float32Array;
  private full: Float32Array;
  private trees: Trunk[];
  private half: { x: number; z: number };
  private columns: number;
  private rows: number;
  version = 0;
  constructor(half: { x: number; z: number }, at: (x: number, z: number) => number, trees: Trunk[]) {
    this.half = half;
    this.trees = trees;
    this.columns = Math.ceil(half.x * 2) + 1;
    this.rows = Math.ceil(half.z * 2) + 1;
    this.land = new Float32Array(this.columns * this.rows);
    for (let j = 0; j < this.rows; j++)
      for (let i = 0; i < this.columns; i++) this.land[j * this.columns + i] = at(i - half.x, j - half.z);
    this.solid = this.land.slice();
    this.full = this.land.slice();
  }
  private mark(map: Float32Array, x: number, z: number, r: number, top: (u: number, v: number) => number) {
    const a = x + this.half.x,
      b = z + this.half.z;
    for (let j = Math.max(0, Math.ceil(b - r)); j <= Math.min(this.rows - 1, b + r); j++)
      for (let i = Math.max(0, Math.ceil(a - r)); i <= Math.min(this.columns - 1, a + r); i++) {
        const k = j * this.columns + i;
        map[k] = Math.max(map[k], top(i - a, j - b));
      }
  }
  update(items: Copy[]) {
    this.version++;
    this.solid.set(this.land);
    for (const item of items) {
      if (!item.pose || catalog[item.model].kind !== 'Buildings') continue;
      const p = footprint(item, item.pose),
        roof = item.pose.y + clamp(Math.min(p.w, p.d) * 1.9, 4, 14);
      this.mark(this.solid, p.x, p.z, Math.hypot(p.w, p.d) + 0.7, (x, z) =>
        Math.abs(x * p.c - z * p.s) < p.w + 0.5 && Math.abs(x * p.s + z * p.c) < p.d + 0.5 ? roof : -1e3,
      );
    }
    this.full.set(this.solid);
    for (const t of this.trees) {
      const r = Math.max(0.7, t.r);
      this.mark(this.full, t.x, t.z, r, (u, v) => t.y + tableTop + t.h * (1 - (Math.hypot(u, v) * 0.7) / r));
    }
  }
  ground(x: number, z: number) {
    return this.look(this.land, x, z);
  }
  private look(map: Float32Array, x: number, z: number) {
    const i = Math.round(x + this.half.x),
      j = Math.round(z + this.half.z);
    return i < 0 || j < 0 || i >= this.columns || j >= this.rows ? -1e3 : map[j * this.columns + i];
  }
  // The angle above the horizon at which a camera sees this point
  need(trees: boolean, x: number, y: number, z: number, u: number, v: number, from: number, range: number) {
    const map = trees ? this.full : this.solid;
    let incline = 0;
    for (let d = from; d <= range; d += 0.7)
      incline = Math.max(incline, (this.look(map, x + u * d, z + v * d) - y + 1.25) / d);
    return Math.atan(incline);
  }
  // How far out a line that rises from this point is still inside the hill
  buried(x: number, y: number, z: number, u: number, v: number, tilt: number, range: number) {
    let out = 0;
    for (let d = 2; d <= range; d += 1)
      if (this.look(this.land, x + u * d, z + v * d) > y + d * Math.tan(tilt)) out = d;
    return out / Math.cos(tilt);
  }
  // For a still camera, such as the one that opens Build
  angle = (x: number, y: number, z: number, u: number, v: number, range: number) =>
    Math.min(1.13, this.need(true, x, y, z, u, v, 2.24, range) + 0.07);
}

// Blend chords centred on the car, so that a curve enters and leaves gradually.
const window = 26;
function railHeading(route: Route, distance: number) {
  let x = 0,
    z = 0;
  for (let d = 2; d < window; d += 2) {
    const a = route.at((distance + d) / unit),
      b = route.at((distance - d) / unit);
    const weight = d * (1 - (d / window) ** 2) ** 2;
    x += (a.x - b.x) * weight;
    z += (a.z - b.z) * weight;
  }
  return -Math.atan2(z, x);
}

const step = 4;
interface Plan {
  tilt: Float32Array;
  // How many times farther away than usual
  away: Float32Array;
  version: number;
}
export function follower(track: Track, skyline: Skyline) {
  const scene = placed(track),
    plans = new Map<string, Plan>();
  const lead = 38 * radians,
    range = 41;
  // What is needed along a route when the camera is on its right (1) or left (-1)
  function survey(route: Route, side: number) {
    const length = route.length * unit,
      n = Math.max(2, Math.ceil(length / step));
    const land = new Float32Array(n),
      leaves = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = (i * length) / n,
        p = scene(route.at(s / unit)),
        turn = side * lead - railHeading(route, s),
        u = Math.cos(turn),
        v = Math.sin(turn);
      // Inside a tunnel only the camera itself has to stay clear of the hill.
      const hidden = skyline.ground(p.x, p.z) > p.y + 3,
        from = hidden ? range * 0.8 : 2.4;
      land[i] = skyline.need(false, p.x, p.y + 2.2, p.z, u, v, from, range);
      leaves[i] = hidden ? 0 : skyline.need(true, p.x, p.y + 2.2, p.z, u, v, 4, range);
    }
    return { land, leaves };
  }
  const around = (values: Float32Array, i: number, closed: boolean) => {
    const n = values.length;
    return values[closed ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i))];
  };
  function smoothed(values: Float32Array, closed: boolean, reach: number, passes: number) {
    let now = values;
    for (let pass = 0; pass < passes; pass++) {
      const next = new Float32Array(now.length);
      for (let i = 0; i < now.length; i++) {
        let sum = 0;
        for (let k = -reach; k <= reach; k++) sum += around(now, i + k, closed);
        next[i] = sum / (2 * reach + 1);
      }
      now = next;
    }
    return now;
  }
  // One side for the whole layout, so that a change of route never swings the camera over.
  let side = 1;
  function choose() {
    const cost = [1, -1].map((side) => {
      let sum = 0;
      for (const { id } of track.routes) {
        const route = track.route(id),
          { land, leaves } = survey(route, side);
        sum += land.reduce((a, v, i) => a + Math.max(v, leaves[i] * 0.8), 0) / land.length;
        if (!route.closed) continue;
        // From outside a loop the rest of the layout is the background.
        let area = 0;
        for (let i = 0; i < 60; i++) {
          const a = route.at((route.length * i) / 60),
            b = route.at((route.length * (i + 1)) / 60);
          area += a.x * b.z - b.x * a.z;
        }
        if (area * side > 0) sum += 0.09;
      }
      return sum;
    });
    side = cost[0] <= cost[1] ? 1 : -1;
  }
  choose();
  function plan(route: Route) {
    const known = plans.get(route.name);
    if (known?.version === skyline.version) return known;
    const { land, leaves } = survey(route, side),
      n = land.length;
    const widened = (values: Float32Array) =>
      values.map((_, i) => {
        let most = 0;
        for (let k = -5; k <= 5; k++) most = Math.max(most, around(values, i + k, route.closed));
        return most;
      });
    const wide = widened(land);
    // A single tree may pass in front of the train. A wood may not.
    const wood = smoothed(leaves, route.closed, 5, 1);
    const tilt = smoothed(
      wide.map((v, i) => clamp(Math.max(v, wood[i] * 0.92) + 0.05, 13 * radians, 50 * radians)),
      route.closed,
      5,
      3,
    );
    // A tunnel can run under a peak that is taller than the camera's distance. Step back then, so
    // that the mountain is in the picture until the train comes out, and not the rock in front.
    const back = tilt.map((angle, i) => {
      const s = (i * route.length * unit) / n,
        p = scene(route.at(s / unit)),
        turn = side * lead - railHeading(route, s);
      const out = skyline.buried(p.x, p.y + 2.2, p.z, Math.cos(turn), Math.sin(turn), angle, 90);
      return out < 14 ? 0 : clamp((out + 75) / range, 1, 3.4) - 1;
    });
    const away = back.some((v) => v > 0) ? smoothed(widened(widened(back)), route.closed, 4, 3).map((v) => v + 1) : back.fill(1);
    const made = { tilt, away, version: skyline.version };
    plans.set(route.name, made);
    return made;
  }
  type Shot = { heading: number; bearing: number; tilt: number; range: number; trail: number };
  function shot(route: Route, distance: number, first: boolean, portrait: boolean): Shot {
    const { tilt: tilts, away } = plan(route),
      n = tilts.length;
    const at = (distance / (route.length * unit)) * n,
      i = Math.floor(at),
      f = at - i;
    const a = around(tilts, i, route.closed),
      b = around(tilts, i + 1, route.closed);
    const back = around(away, i, route.closed),
      reach = back + (around(away, i + 1, route.closed) - back) * f;
    const tilt = a + (b - a) * smooth(0, 1, f),
      t = clamp((tilt / radians - 13) / 26, 0, 1);
    return {
      heading: railHeading(route, distance),
      bearing: side * (first ? 42 - 15 * t : 56 - 24 * t) * radians,
      tilt: tilt + (first ? 0 : 2 * radians),
      range: (first ? 41 : 34) * reach,
      trail: first ? (portrait ? 1.18 : 3.94) - 3.1 * t : 0.481,
    };
  }
  // After a change of route ease into the new shot over the next metres.
  let last: { route: string; shot: Shot; s: number } | undefined,
    offset: { turn: number; tilt: number; from: number } | undefined;
  return (route: Route, distance: number, first: boolean, portrait = false): Shot => {
    const now = shot(route, distance, first, portrait);
    if (last && last.route !== route.name) {
      const turn = last.shot.heading - now.heading;
      offset = { turn: Math.atan2(Math.sin(turn), Math.cos(turn)), tilt: last.shot.tilt - now.tilt, from: distance };
    }
    if (offset) {
      const left = 1 - smooth(0, 30, Math.abs(distance - offset.from));
      if (left <= 0) offset = undefined;
      else {
        now.heading += offset.turn * left;
        now.tilt += offset.tilt * left;
      }
    }
    last = { route: route.name, shot: now, s: distance };
    return now;
  };
}
