// The shed around a turntable, where the engines stand. Its stalls follow the real tracks, so it
// always fits. Everything that people see of it can be chosen: shape, walls, roof, doors and trim.
import * as T from 'three';
import { Batch, blackIron, matte, satin, warm, type Color, type V } from '../render/kit.ts';
import { brick, limestone, pane, roofTiles } from '../world/buildings.ts';
import { sillWood } from '../world/joinery.ts';
import { turntable } from '../track/parts.ts';
import { rgb, type Paint } from './ground.ts';
import { sign, wall, window } from './parts.ts';
import type { Table, TableTrack } from './track.ts';

export const shedRoofs = ['ridge', 'lean', 'gables', 'monitor', 'barrel', 'flat'] as const;
type Which = string | number | readonly (string | number)[];
export interface RoundhouseWish {
  // Which tracks get a stall: the id of a group such as "stall", or a list of line ids or numbers.
  // All that end at a buffer stop, if it is left out
  tracks?: Which;
  // Metres from the pivot to the doors and to the back wall
  front?: number;
  back?: number;
  // Height of the walls above the rails, and how much the roof rises from there
  height?: number;
  rise?: number;
  roof?: (typeof shedRoofs)[number];
  walls?: Paint;
  wallSkin?: T.Material;
  base?: Paint;
  roofColor?: Paint;
  roofSkin?: T.Material;
  trim?: Paint;
  // Open doors stand between the tracks. Trains come and go, so doors are never drawn shut.
  doors?: 'open' | 'none';
  doorColor?: Paint;
  // An arch over every door
  arched?: boolean;
  windows?: boolean;
  frames?: Paint;
  skylights?: boolean;
  // A smoke vent over every stall
  vents?: boolean;
  numbers?: boolean;
  lights?: boolean;
  floor?: Paint;
  // Stalls without a roof
  roofless?: Which;
  snow?: number;
}
export interface Stall {
  number: number;
  line: string;
  // Where an engine stands: the middle of the stall, with +x away from the pivot
  x: number;
  y: number;
  z: number;
  turn: number;
  // Metres from the pivot
  front: number;
  back: number;
  // Height of the roof above the rails at some metres from the pivot
  roof: (metres: number) => number;
}

const step = (turntable.step * Math.PI) / 180,
  slant = Math.tan(step / 2),
  round = Math.cos(step / 2);
const tint = new T.Color();
const hex = (p: Paint, by = 1) => {
  const [r, g, b] = rgb(p);
  return tint.setRGB(r * by, g * by, b * by).getHex();
};

// A solid between four corners above and the same four below, with a texture in real metres
export function slab(top: V[], thick: number) {
  const low = top.map(([x, y, z]): V => [x, y - thick, z]),
    at: number[] = [],
    uv: number[] = [];
  const face = (a: V, b: V, c: V, d: V) => {
    const u = new T.Vector3(...b).sub(new T.Vector3(...a)),
      n = u.clone().cross(new T.Vector3(...d).sub(new T.Vector3(...a))).normalize();
    // Along the most level direction of the face
    const across = new T.Vector3(0, 1, 0).cross(n);
    if (across.lengthSq() < 1e-4) across.set(0, 0, 1);
    across.normalize();
    const up = n.clone().cross(across);
    for (const p of [a, b, c, a, c, d]) {
      at.push(...p);
      const q = new T.Vector3(...p);
      uv.push(q.dot(across) / 4, q.dot(up) / 3.3);
    }
  };
  face(top[0], top[1], top[2], top[3]);
  face(low[3], low[2], low[1], low[0]);
  for (let i = 0; i < 4; i++) face(low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i]);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// An upright board of any outline, in the plane of x and y
function board(outline: [number, number][], thick: number, hole?: T.Path) {
  const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)));
  if (hole) shape.holes.push(hole);
  const g = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 10 }),
    uv = g.getAttribute('uv');
  g.translate(0, 0, -thick / 2);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 2);
  return g;
}

export function roundhouse(b: Batch, table: Table, wish: RoundhouseWish, land: (x: number, z: number) => number): Stall[] {
  const { roof = 'ridge', doors = 'open', arched = false, windows = true, skylights = true, vents = true, numbers = true, lights = true, snow = 0 } = wish;
  const pick = (which: Which) =>
    [which].flat().flatMap((one) => {
      const found = table.tracks.filter((t) => (typeof one === 'number' ? t.number === one : t.line === one || t.name === one || t.line.replace(/ \d+$/, '') === one));
      if (!found.length) throw Error(`"${table.name}" has no track ${JSON.stringify(one)}. It has: ${table.tracks.map((t) => t.line).join(', ')}.`);
      return found;
    });
  const tracks = wish.tracks === undefined ? table.tracks.filter((t) => t.stall) : [...new Set(pick(wish.tracks))],
    open = new Set(wish.roofless === undefined ? [] : pick(wish.roofless));
  const through = tracks.find((t) => !t.stall);
  if (through) throw Error(`"${through.line}" leads on to the rest of the railway, so it can't be a stall.`);
  if (!tracks.length) throw Error(`kit.roundhouse found no stall at "${table.name}". A stall is a track that ends at a buffer.`);
  if (!shedRoofs.includes(roof)) throw Error('The roof of a roundhouse is one of: ' + shedRoofs.join(', ') + '.');
  const shortest = Math.min(...tracks.map((t) => t.straight)),
    front = wish.front ?? 21.5,
    // Behind the buffer stops, whatever the wish
    back = Math.max(wish.back ?? 0, ...tracks.map((t) => t.straight + 1.5));
  if (!(front >= 20.5)) throw Error('The front of a roundhouse is at least 20.5 m from the pivot. Nearer to it the doors have no room between the tracks.');
  if (!(back > front + 8)) throw Error(`A roundhouse from ${front} to ${back.toFixed(1)} m is too short for an engine. Give its stalls longer tracks. The shortest is straight up to ${shortest.toFixed(1)} m from the pivot.`);
  const height = Math.max(5.3, wish.height ?? 5.9),
    rise = roof === 'flat' ? 0.25 : Math.max(0.3, wish.rise ?? { ridge: 2.3, lean: 1.9, gables: 1.9, monitor: 1.1, barrel: 2.4 }[roof]);
  const walls = wish.walls ?? 0x8a4b38,
    skin = wish.wallSkin ?? brick,
    base = hex(wish.base ?? 0x8b8579),
    cover = wish.roofColor ?? 0x4b4845,
    tiles = wish.roofSkin ?? roofTiles,
    trim = hex(wish.trim ?? 0xa39a88),
    leaf = wish.doorColor ?? 0x3c4a3e,
    frames = hex(wish.frames ?? 0xd8d0bd),
    floor = hex(wish.floor ?? 0x77716a);
  const over = 0.7,
    from = front - over,
    to = back + over,
    middle = (front + back) / 2;
  // The roof as a line from the doors to the back wall: metres from the pivot, height
  const share = (r: number) => (r - from) / (to - from);
  const profile: [number, number][] =
    roof === 'ridge'
      ? [[from, height], [front + (back - front) * 0.4, height + rise], [to, height - 0.4]]
      : roof === 'lean'
        ? [[from, height + rise], [to, height - 0.3]]
        : roof === 'barrel'
          ? Array.from({ length: 13 }, (_, i): [number, number] => {
              const r = from + ((to - from) * i) / 12;
              return [r, height + rise * Math.sqrt(Math.max(0, 1 - (2 * share(r) - 1) ** 2 * 0.985))];
            })
          : roof === 'monitor'
            ? [[from, height], [middle - 4, height + rise], [middle + 4, height + rise], [to, height - 0.2]]
            : [[from, height + rise], [to, height]];
  const line = (r: number) => {
    const i = Math.max(1, profile.findIndex(([x]) => x >= r - 1e-6)),
      [a, ya] = profile[i - 1],
      [c, yc] = profile[i];
    return ya + ((yc - ya) * (r - a)) / (c - a);
  };
  // On gables, the ridge of every stall points at the pivot.
  const top = (r: number) => (roof === 'gables' ? height + rise * (r / back) : line(r));
  const has = (position: number) => tracks.some((t) => t.position === ((position - 1 + turntable.positions) % turntable.positions) + 1);
  const ray = (angle: number, draw: () => void) => b.stamp([table.x, table.y, table.z], -angle, [1, 1, 1], draw);
  const thick = 0.18;

  const stall = (track: TableTrack) => {
    const { position } = track,
      bare = open.has(track),
      first = !has(position - 1),
      last = !has(position + 1),
      // Half the width at x metres. The outer walls carry a little more roof.
      half = (x: number, side: number) => x * slant + ((side < 0 && first) || (side > 0 && last) ? 0.55 : 0);
    const low = Math.min(...[front, middle, back].map((r) => {
      const p = table.at(r, track);
      return land(p.x, p.z) - table.y;
    }), -0.6);
    ray(track.angle, () => {
      // The floor lies level with the feet of the rails. A pit between them lets people work under an engine.
      const deep = Math.min(2.5, -low + 0.2);
      b.add(slab([[front - 0.3, -0.1, front * slant], [back, -0.1, back * slant], [back, -0.1, -back * slant], [front - 0.3, -0.1, -front * slant]], deep), floor, [0, 0, 0], [1, 1, 1], matte);
      const end = Math.min(track.straight - 2.2, back - 2);
      if (end - front > 6) {
        b.box(0x211e1b, [(front + 1.5 + end) / 2, -0.085, 0], [end - front - 1.5, 0.02, 1.08], matte);
        for (const s of [-1, 1]) b.box(base, [(front + 1.5 + end) / 2, -0.08, s * 0.6], [end - front - 1.5, 0.05, 0.12], matte);
      }
      // Back wall
      const wide = 2 * back * slant;
      wall(b, hex(walls), [back, line(back) / 2 - 0.1, 0], [0.42, line(back) - 0.1, wide], skin);
      wall(b, base, [back + 0.05, 0.2, 0], [0.54, 0.9, wide + 0.1], limestone);
      if (windows) {
        const n = Math.max(1, Math.floor((wide - 0.8) / 3.1));
        for (let i = 0; i < n; i++)
          window(b, [back + 0.23, 2.75, (i - (n - 1) / 2) * (wide / n)], [1.7, 2.5], { turn: Math.PI / 2, panes: [3, 4], frame: frames });
      }
      // Above the doors
      const gate = 5.02,
        span = front * slant,
        head = roof === 'gables' ? height - 0.1 : line(front) - 0.12;
      const outline: [number, number][] = [[-span, gate], [span, gate], [span, head]];
      if (roof === 'gables') outline.push([0, top(front) - 0.12]);
      outline.push([-span, head]);
      b.add(board(outline, 0.45), hex(walls), [front, 0, 0], [1, 1, 1], skin, [0, Math.PI / 2, 0]);
      if (arched) {
        // Stones in the upper corners turn the opening into an arch, clear of every train.
        for (const s of [-1, 1])
          b.add(board([[s * span, 4.95], [s * (span - 0.24), 4.95], [s * (span - 0.24), 4.2], [s * span, 3.6]].reverse() as [number, number][], 0.5), trim, [front, 0, 0], [1, 1, 1], satin, [0, Math.PI / 2, 0]);
        b.box(trim, [front - 0.27, gate + 0.1, 0], [0.1, 0.36, span * 2 - 0.5], satin);
        b.box(trim, [front - 0.3, gate + 0.22, 0], [0.16, 0.6, 0.5], satin);
      } else b.box(trim, [front - 0.05, gate + 0.06, 0], [0.58, 0.24, span * 2 - 0.46], matte);
      if (numbers && head - gate > 0.75)
        // The same number as on the turntable's dial
        sign(b, String(track.number), [front - 0.3, gate + 0.18 + Math.min(0.55, (head - gate) / 2), 0], [0.72, 0.72], { ink: '#f3ead2', back: '#23303a', turn: -Math.PI / 2, both: true });
      if (doors === 'open')
        for (const s of [-1, 1])
          // Each leaf stands along the line half way to the next track.
          b.stamp([front - 0.25, 0, s * ((front - 0.25) * slant - 0.04)], (-s * step) / 2, [1, 1, 1], () => {
            // The tracks come closer to each other towards the pit, and a train needs 1.9 m on both sides.
            const long = Math.min(2.1, front * slant - 0.2, (front - 0.25) / round - 19.15);
            b.box(hex(leaf), [-long / 2, 2.42, 0], [long, 4.7, 0.06], sillWood);
            for (const y of [0.45, 2.4, 4.35]) b.box(hex(leaf, 0.72), [-long / 2, y, -s * 0.035], [long - 0.05, 0.2, 0.025], matte);
            for (const y of [0.45, 4.35]) b.box(0x222222, [-0.35, y, -s * 0.05], [0.7, 0.09, 0.01], blackIron);
          });

      // Roof
      if (!bare) {
        if (roof === 'gables') {
          for (const s of [-1, 1]) {
            const corners: V[] = [[from, height - 0.02, s * half(from, s)], [to, height - 0.02, s * half(to, s)], [to, top(to), 0], [from, top(from), 0]];
            b.add(slab(s > 0 ? corners : corners.reverse(), thick), hex(cover), [0, 0, 0], [1, 1, 1], tiles);
            if (snow) b.add(slab((s > 0 ? corners : corners).map(([x, y, z]): V => [x, y + snow, z * 0.97]), snow), 0xe9f0f8, [0, 0, 0], [1, 1, 1], matte);
          }
          b.rod(hex(cover, 0.7), [from, top(from) + 0.04, 0], [to, top(to) + 0.04, 0], 0.12, matte, 8);
          b.add(board([[-back * slant, height - 0.15], [back * slant, height - 0.15], [0, top(back) - 0.15]], 0.4), hex(walls), [back, 0, 0], [1, 1, 1], skin, [0, Math.PI / 2, 0]);
        } else
          for (let i = 1; i < profile.length; i++) {
            const [x1, y1] = profile[i - 1],
              [x2, y2] = profile[i];
            const corners = (up: number): V[] => [[x1, y1 + up, half(x1, 1)], [x2, y2 + up, half(x2, 1)], [x2, y2 + up, -half(x2, -1)], [x1, y1 + up, -half(x1, -1)]];
            b.add(slab(corners(0), thick), hex(cover), [0, 0, 0], [1, 1, 1], tiles);
            if (snow) b.add(slab(corners(snow), snow), 0xe9f0f8, [0, 0, 0], [1, 1, 1], matte);
          }
        for (const [r, y] of roof === 'gables' ? [] : [[from - 0.05, line(from)], [to + 0.05, line(to)]])
          b.rod(0x5f5b54, [r, y - 0.16, half(r, 1)], [r, y - 0.16, -half(r, -1)], 0.1, satin, 8);
        if (roof === 'ridge') b.rod(hex(cover, 0.7), [profile[1][0], profile[1][1] + 0.03, half(profile[1][0], 1)], [profile[1][0], profile[1][1] + 0.03, -half(profile[1][0], -1)], 0.13, matte, 8);
        if (roof === 'monitor') {
          // A long lantern with windows on both sides stands on the roof.
          const [a, c] = [middle - 2.6, middle + 2.6],
            y = height + rise;
          for (const [x, turn] of [[a, -Math.PI / 2], [c, Math.PI / 2]]) {
            b.box(trim, [x, y + 0.85, 0], [0.16, 1.7, 2 * x * slant], satin);
            window(b, [x + Math.sign(turn) * 0.09, y + 0.92, 0], [2 * x * slant - 0.7, 1.15], { turn, panes: [6, 1], frame: frames, sill: false });
          }
          const cap = (x1: number, y1: number, x2: number, y2: number) =>
            b.add(slab([[x1, y1, half(x1, 1)], [x2, y2, half(x2, 1)], [x2, y2, -half(x2, -1)], [x1, y1, -half(x1, -1)]], thick), hex(cover), [0, 0, 0], [1, 1, 1], tiles);
          cap(a - 0.6, y + 1.8, middle, y + 2.5);
          cap(middle, y + 2.5, c + 0.6, y + 1.8);
        }
        const on = (r: number, z: number, up: number): V => [r, (roof === 'gables' ? height + (top(r) - height) * (1 - Math.abs(z) / (r * slant)) : line(r)) + up, z];
        if (skylights && roof !== 'monitor' && roof !== 'gables') {
          const x1 = front + (back - front) * 0.52,
            x2 = Math.min(back - 2, x1 + 5);
          // On a round roof the glass follows the curve.
          const cuts = [x1, ...profile.map(([x]) => x).filter((x) => x > x1 + 0.1 && x < x2 - 0.1), x2];
          for (let i = 1; i < cuts.length; i++) {
            const [p, q] = [cuts[i - 1], cuts[i]];
            b.add(slab([on(p, 1.5, 0.1), on(q, 1.5, 0.1), on(q, -1.5, 0.1), on(p, -1.5, 0.1)], 0.1), trim, [0, 0, 0], [1, 1, 1], satin);
            for (let k = 0; k < 4; k++) {
              const z = -1.38 + k * 0.7;
              b.add(slab([on(p, z + 0.64, 0.13), on(q, z + 0.64, 0.13), on(q, z, 0.13), on(p, z, 0.13)], 0.03), 0xffffff, [0, 0, 0], [1, 1, 1], pane);
            }
          }
        }
        if (vents) {
          const r = front + (back - front) * 0.24,
            [, y] = on(r, 0, 0);
          b.box(0x3a3836, [r, y + 0.1, 0], [1.2, 0.6, 1.2], blackIron);
          b.cyl(0x3a3836, [r, y + 1.15, 0], 0.34, 1.9, 'y', blackIron, 16, 0.28);
          for (const z of [-0.26, 0.26]) b.rod(0x3a3836, [r, y + 2, z], [r, y + 2.4, z], 0.03, blackIron, 5);
          b.cyl(0x3a3836, [r, y + 2.5, 0], 0.55, 0.26, 'y', blackIron, 16, 0.08);
        }
        if (lights) for (const r of [front + 3, middle, back - 3]) b.ball(0xffffff, [r, 5.1, 0], [0.17, 0.17, 0.17], warm);
      }
      if (lights) {
        b.rod(0x222222, [front - 0.2, gate + 0.75, span - 0.55], [front - 0.8, gate + 0.75, span - 0.55], 0.035, blackIron, 6);
        b.cyl(0x23302c, [front - 0.8, gate + 0.63, span - 0.55], 0.24, 0.14, 'y', blackIron, 14, 0.06);
        b.ball(0xffffff, [front - 0.8, gate + 0.54, span - 0.55], [0.1, 0.1, 0.1], warm);
      }
    });
    // Between two stalls stand posts. The outer walls are solid.
    for (const side of [-1, 1]) {
      const outer = side < 0 ? first : last;
      if (side > 0 && !outer) continue;
      ray(track.angle + (side * step) / 2, () => {
        const [near, far] = [front / round, back / round];
        const head = (x: number) => (roof === 'gables' ? height : line(x * round)) - thick;
        wall(b, hex(walls), [near, (head(near) - 0.1) / 2, 0], [0.62, head(near) - 0.1, 0.46], skin);
        b.box(base, [near, 0.35, 0], [0.72, 0.9, 0.54], matte);
        b.box(trim, [near, 5.08, 0], [0.7, 0.2, 0.52], matte);
        if (!outer) {
          for (const r of [0.3, 0.55, 0.8]) {
            const x = near + (far - near) * r;
            b.box(hex(wish.trim ?? 0x4d3a2a, 0.8), [x, head(x) / 2 - 0.05, 0], [0.28, head(x) - 0.1, 0.28], matte);
          }
          return;
        }
        const out: [number, number][] = [[near, -0.2], [far, -0.2], [far, head(far)]];
        if (roof !== 'gables') for (const [r, y] of [...profile].reverse()) if (r / round > near && r / round < far) out.push([r / round, y - thick]);
        out.push([near, head(near)]);
        b.add(board(out, 0.42), hex(walls), [0, 0, 0], [1, 1, 1], skin);
        b.box(base, [(near + far) / 2, 0.2, 0], [far - near, 0.9, 0.54], matte);
        if (windows) {
          const n = Math.max(1, Math.floor((far - near - 2) / 3.6));
          for (let i = 0; i < n; i++)
            window(b, [near + 1 + ((i + 0.5) * (far - near - 2)) / n, 2.75, side * 0.22], [1.6, 2.5], { turn: side > 0 ? 0 : Math.PI, panes: [3, 4], frame: frames });
        }
      });
    }
  };
  tracks.forEach(stall);
  return tracks.map((track) => {
    const { x, y, z } = table.at((front + back) / 2, track);
    return { number: track.number, line: track.line, x, y, z, turn: track.turn, front, back, roof: top };
  });
}
export type { Color };
