// Where a model fits on the table, and the light that shows it. The places come from the same test
// that every placed model has to pass, so what is lit is really free.
import * as T from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { catalog } from '../railway/catalog.ts';
import type { Copy, Item } from '../railway/layout.ts';
import type { Point } from '../railway/line.ts';
import { dimensions, footprint, type Plot, type Plots } from '../world/plots.ts';

export interface Spot extends Point {
  yaw: number;
}
type Bounds = { x: number; z: number };
export const isPerson = (item: Pick<Item, 'model'>) => catalog[item.model].kind === 'People';
const quarter = Math.PI / 2;
// Most places to try for one direction of the model. A large table gets a wider grid.
const most = 14000;

// Search the table a little at a time, so that the page stays smooth.
export class OpenGround {
  private plots: Plots;
  private bounds: Bounds;
  // Models of one size have the same places, until something on the table changes.
  private known = new Map<string, Spot[]>();
  private scenery?: readonly Copy[];
  private job = 0;
  constructor(plots: Plots, bounds: Bounds) {
    this.plots = plots;
    this.bounds = bounds;
  }
  get step() {
    return Math.max(1.25, Math.sqrt((4 * this.bounds.x * this.bounds.z) / most));
  }
  // Every place where a model fits as it is turned now. A new model may start in another direction,
  // if it has no room in this one.
  search(item: Copy, scenery: readonly Copy[], yaw: number, anyway: boolean, done: (spots: Spot[]) => void) {
    this.stop();
    if (scenery !== this.scenery) this.known.clear();
    this.scenery = scenery;
    const others = scenery.filter((c) => c.id !== item.id && c.pose),
      person = isPerson(item);
    const key = [person, item.model === 'skier', ...dimensions(item.model), others.length === scenery.length ? '' : item.id, yaw, anyway].join();
    const known = this.known.get(key);
    if (known) return done(known);
    const { x: w, z: d } = this.bounds,
      { step, plots } = this,
      spots: Spot[] = [];
    // Sideways first, then at an angle
    const turns = person || !anyway ? [] : [quarter, quarter / 2, -quarter / 2, quarter / 3, -quarter / 3].map((by) => yaw + by);
    let x = -w,
      turn = yaw;
    const work = () => {
      for (const start = performance.now(); performance.now() - start < 11; ) {
        for (let z = -d; z <= d; z += step) if (!plots.inspect(item, others, x, z, turn).issue) spots.push({ x, z, yaw: turn });
        x += step;
        if (x <= w) continue;
        x = -w;
        const next = spots.length ? undefined : turns.shift();
        if (next === undefined) {
          this.job = 0;
          this.known.set(key, spots);
          return done(spots);
        }
        turn = next;
      }
      this.job = setTimeout(work);
    };
    work();
  }
  stop() {
    clearTimeout(this.job);
    this.job = 0;
  }
  // The free place that a point means. Next to a track or a wall the model slides along it, as long
  // as the point is still on the model. It never turns by itself.
  near(item: Copy, scenery: readonly Copy[], spots: readonly Spot[], { x, z }: Point, yaw: number): Spot | undefined {
    const others = scenery.filter((c) => c.id !== item.id && c.pose),
      free = (x: number, z: number) => !this.plots.inspect(item, others, x, z, yaw).issue;
    if (free(x, z)) return { x, z, yaw };
    const [w, d] = dimensions(item.model);
    let far = Math.min(w, d) / 2 + this.step * 0.75,
      best: Spot | undefined;
    for (const spot of spots) {
      const range = Math.hypot(spot.x - x, spot.z - z);
      if (range < far && spot.yaw === yaw) [far, best] = [range, spot];
    }
    if (!best) return;
    // From there as close to the point as it goes
    let [near, gone] = [0, 1];
    for (let i = 0; i < 6; i++) {
      const t = (near + gone) / 2;
      if (free(best.x + (x - best.x) * t, best.z + (z - best.z) * t)) near = t;
      else gone = t;
    }
    return { x: best.x + (x - best.x) * near, z: best.z + (z - best.z) * near, yaw };
  }
}

// Marks per metre on the map of the lit ground
const grain = 3;
const pad = 2;

// White light can't be seen on snow.
export const tones = { day: { fill: 0xffffff, edge: 0xffffff, much: 0.3 }, snow: { fill: 0x1f7ff0, edge: 0x0b56bd, much: 0.3 } };

// The lit ground, laid over hills and platforms, with a dashed line around it
export class GroundLight {
  private group = new T.Group();
  private plots: Plots;
  private bounds: Bounds;
  private fill = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, side: T.DoubleSide });
  private edge = new LineMaterial({ color: 0xffffff, linewidth: 1.7, dashed: true, dashSize: 1.7, gapSize: 1.5, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
  constructor(scene: T.Scene, plots: Plots, bounds: Bounds, tone = tones.day) {
    this.plots = plots;
    this.bounds = bounds;
    this.fill.color.set(tone.fill);
    this.fill.opacity = tone.much;
    this.edge.color.set(tone.edge);
    this.group.visible = false;
    scene.add(this.group);
  }
  resize(w: number, h: number) {
    this.edge.resolution.set(w, h);
  }
  hide() {
    this.group.visible = false;
    for (const part of this.group.children) (part as T.Mesh).geometry.dispose();
    this.group.clear();
  }
  show(item: Copy, spots: readonly Spot[], span: number) {
    this.hide();
    if (!spots.length) return;
    const { x: hx, z: hz } = this.bounds;
    const w = Math.ceil((hx + pad) * 2 * grain),
      h = Math.ceil((hz + pad) * 2 * grain);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#fff';
    for (const { x, z, yaw } of spots) {
      const plot: Plot = footprint(item, { x, y: 0, z, yaw });
      ctx.setTransform(plot.c * grain, -plot.s * grain, plot.s * grain, plot.c * grain, (x + hx + pad) * grain, (z + hz + pad) * grain);
      // Neighbors on the grid grow together into one area.
      ctx.fillRect(-plot.w - 0.1, -plot.d - 0.1, plot.w * 2 + 0.2, plot.d * 2 + 0.2);
      if (isPerson(item)) ctx.fillRect(-span * 0.55, -span * 0.55, span * 1.1, span * 1.1);
    }
    const field = new Float32Array(w * h),
      { data } = ctx.getImageData(0, 0, w, h);
    for (let i = 0; i < field.length; i++) field[i] = data[i * 4 + 3] / 255;
    const soft = average(average(field, w, h, 2), w, h, 2);
    const ground = (u: number, v: number): [number, number, number] => {
      const x = u / grain - hx - pad,
        z = v / grain - hz - pad;
      return [x, this.plots.level(x, z), z];
    };
    this.group.add(this.area(soft, w, h, ground));
    for (const loop of outlines(soft, w, h)) {
      if (loop.length < 18) continue;
      const positions = loop.flatMap(([u, v]) => {
        const [x, y, z] = ground(u, v);
        return [x, y + 0.34, z];
      });
      const line = new Line2(new LineGeometry().setPositions(positions), this.edge);
      line.computeLineDistances();
      line.renderOrder = 9;
      line.raycast = () => {};
      line.frustumCulled = false;
      this.group.add(line);
    }
    this.group.visible = true;
  }
  // Only the squares that are lit get a piece of the cover.
  private area(field: Float32Array, w: number, h: number, ground: (u: number, v: number) => [number, number, number]) {
    const cell = 3,
      positions: number[] = [],
      alphas: number[] = [],
      index: number[] = [],
      numbers = new Map<number, number>();
    const corner = (u: number, v: number) => {
      const key = v * w + u;
      let n = numbers.get(key);
      if (n === undefined) {
        n = positions.length / 3;
        const [x, y, z] = ground(u, v);
        positions.push(x, y + 0.24, z);
        const a = Math.min(1, Math.max(0, (field[Math.min(h - 1, v) * w + Math.min(w - 1, u)] - 0.3) / 0.4));
        alphas.push(1, 1, 1, a);
        numbers.set(key, n);
      }
      return n;
    };
    for (let v = 0; v + cell < h; v += cell)
      for (let u = 0; u + cell < w; u += cell) {
        const lit = (a: number, b: number) => field[b * w + a] > 0.3;
        if (!lit(u, v) && !lit(u + cell, v) && !lit(u, v + cell) && !lit(u + cell, v + cell)) continue;
        const [a, b, c, d] = [corner(u, v), corner(u + cell, v), corner(u, v + cell), corner(u + cell, v + cell)];
        index.push(a, c, b, b, c, d);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(alphas, 4));
    geo.setIndex(index);
    this.fill.vertexColors = true;
    const mesh = new T.Mesh(geo, this.fill);
    mesh.renderOrder = 8;
    mesh.raycast = () => {};
    mesh.frustumCulled = false;
    return mesh;
  }
}

function average(field: Float32Array, w: number, h: number, reach: number) {
  const pass = (from: Float32Array, step: number, count: number, line: number, lines: number) => {
    const to = new Float32Array(from.length);
    for (let k = 0; k < lines; k++) {
      let sum = 0;
      const at = (i: number) => from[k * line + Math.min(count - 1, Math.max(0, i)) * step];
      for (let i = -reach; i <= reach; i++) sum += at(i);
      for (let i = 0; i < count; i++) {
        to[k * line + i * step] = sum / (reach * 2 + 1);
        sum += at(i + reach + 1) - at(i - reach);
      }
    }
    return to;
  };
  return pass(pass(field, 1, w, w, h), w, h, 1, w);
}

// The lines where a field passes one half, as closed loops (marching squares)
export function outlines(field: Float32Array, w: number, h: number) {
  const next = new Map<number, number>(),
    points = new Map<number, [number, number]>();
  // Every edge of the grid has a number: across at 2n, down at 2n + 1.
  const across = (u: number, v: number) => {
    const n = v * w + u,
      a = field[n],
      b = field[n + 1];
    points.set(2 * n, [u + (0.5 - a) / (b - a), v]);
    return 2 * n;
  };
  const down = (u: number, v: number) => {
    const n = v * w + u,
      a = field[n],
      b = field[n + w];
    points.set(2 * n + 1, [u, v + (0.5 - a) / (b - a)]);
    return 2 * n + 1;
  };
  for (let v = 0; v + 1 < h; v++)
    for (let u = 0; u + 1 < w; u++) {
      const n = v * w + u;
      const code = (field[n] > 0.5 ? 8 : 0) + (field[n + 1] > 0.5 ? 4 : 0) + (field[n + w + 1] > 0.5 ? 2 : 0) + (field[n + w] > 0.5 ? 1 : 0);
      if (!code || code === 15) continue;
      const top = () => across(u, v),
        bottom = () => across(u, v + 1),
        left = () => down(u, v),
        right = () => down(u + 1, v);
      // The lit side is always on the right of the line.
      const link = (from: number, to: number) => next.set(from, to);
      if (code === 1) link(bottom(), left());
      else if (code === 2) link(right(), bottom());
      else if (code === 3) link(right(), left());
      else if (code === 4) link(top(), right());
      else if (code === 5) (link(top(), left()), link(bottom(), right()));
      else if (code === 6) link(top(), bottom());
      else if (code === 7) link(top(), left());
      else if (code === 8) link(left(), top());
      else if (code === 9) link(bottom(), top());
      else if (code === 10) (link(left(), bottom()), link(right(), top()));
      else if (code === 11) link(right(), top());
      else if (code === 12) link(left(), right());
      else if (code === 13) link(bottom(), right());
      else link(left(), bottom());
    }
  const loops: [number, number][][] = [];
  while (next.size) {
    const [start] = next.keys(),
      loop: [number, number][] = [];
    for (let at: number | undefined = start; at !== undefined && next.has(at); ) {
      loop.push(points.get(at)!);
      const to: number = next.get(at)!;
      next.delete(at);
      at = to;
    }
    loop.push(loop[0]);
    loops.push(loop);
  }
  return loops;
}
