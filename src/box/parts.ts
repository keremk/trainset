// Pieces that most layouts need: roofs, windows, walls, platforms, overhead wire, roads,
// water and fences. Sizes are metres of the real thing.
import * as T from 'three';
import { Batch, PI, Surface, enamel, lettering, matte, metal, satin, snowCap, type Color, type Rot, type V } from '../render/kit.ts';
import { brick, limestone, pane, roofTiles } from '../world/buildings.ts';
import { curtains } from '../world/joinery.ts';
import { dress } from './dress.ts';
import { crown, inside, rgb, type Land, type Paint, type Path } from './ground.ts';
import type { OnTrack, Place, TrackView } from './track.ts';
import type { Deck } from './wire.ts';

const tint = new T.Color();
const hex = (paint: Paint) => tint.setRGB(...rgb(paint)).getHex();
const darker = (paint: Paint, share: number) => {
  const [r, g, b] = rgb(paint);
  return tint.setRGB(r * share, g * share, b * share).getHex();
};

// A box whose texture keeps its real size, for walls of stone, brick, plaster or boards
export function wall(b: Batch, color: Color, at: V, size: V, skin: T.Material = brick, turn?: Rot, metres = 4) {
  const g = new T.BoxGeometry(...size),
    uv = g.getAttribute('uv'),
    normal = g.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) {
    const across = Math.abs(normal.getX(i)) > 0.5 ? size[2] : size[0],
      up = Math.abs(normal.getY(i)) > 0.5 ? size[2] : size[1];
    uv.setXY(i, (uv.getX(i) * across) / metres, (uv.getY(i) * up) / (metres * 0.5));
  }
  b.add(g, color, at, [1, 1, 1], skin, turn);
}

export interface RoofWish {
  // Middle of the building at the height of the eaves
  at: V;
  // The ridge runs along the width.
  width: number;
  depth: number;
  rise: number;
  // How far it reaches over the walls
  over?: number;
  gableOver?: number;
  color?: Paint;
  skin?: T.Material;
  thick?: number;
  // Lifts the eaves, for East Asian roofs
  flare?: number;
  // Rows of tiles as small steps
  ribs?: number;
  // Color of the triangle under the ridge. Leave out for none.
  gable?: Paint;
  gableSkin?: T.Material;
  turn?: number;
  // Metres that one texture covers
  metres?: number;
  // Thickness of the snow on it
  snow?: number;
}
function slopes(b: Batch, w: RoofWish, hip: boolean) {
  if (w.snow) {
    const { snow, ...bare } = w,
      over = (w.over ?? 0.5) - 0.06;
    slopes(b, bare, hip);
    slopes(
      b,
      {
        ...bare,
        at: [w.at[0], w.at[1] + (w.thick ?? 0.16) + (w.ribs ? 0.05 : 0), w.at[2]],
        over,
        gableOver: (w.gableOver ?? (w.over ?? 0.5) * 0.8) - 0.06,
        color: 0xe9f0f8,
        skin: snowCap,
        thick: snow,
        ribs: 0,
        gable: undefined,
      },
      hip,
    );
    return;
  }
  const { at, width, depth, rise, over = 0.5, color = 0x9f4928, skin = roofTiles, thick = 0.16, flare = 0, ribs = 0 } = w;
  const { turn = 0, metres = 5, gableOver = over * 0.8 } = w;
  const half = depth / 2,
    pitch = rise / half,
    reach = half + over,
    // The slope passes over the top of the wall, also when it is curved.
    power = 1 + flare * 0.45,
    share = (over / reach) ** power,
    drop = flare ? (rise * share) / (1 - share) : over * pitch;
  const long = width / 2 + (hip ? over : gableOver);
  const across = ribs ? Math.min(160, Math.round((long * 2) / ribs) * 2) : 14,
    up = 8;
  const face = (length: number, run: number, ridge: number) => {
    // One slope: u along the eaves, v from the eaves up to the ridge
    const s = new Surface();
    const height = (v: number, u: number) =>
      -drop + (rise + drop) * (flare ? v ** power : v) + flare * 0.55 * Math.abs(u) ** 3 * (1 - v) ** 2;
    for (const side of [0, -thick])
      for (let j = 0; j <= up; j++)
        for (let i = 0; i <= across; i++) {
          const v = j / up,
            u = (i / across) * 2 - 1;
          const reachHere = length + (ridge - length) * v;
          s.points.push(u * reachHere, height(v, u) + side + (ribs && !side && i % 2 ? 0.05 : 0), run * (1 - v));
          s.uv.push((u * reachHere) / metres, (v * Math.hypot(run, rise + drop)) / (metres * 0.83));
          if (i && j) {
            const k = (side ? (up + 1) * (across + 1) : 0) + j * (across + 1) + i,
              p = k - across - 2;
            if (side) s.indexes.push(p, k, p + 1, p, k - 1, k);
            else s.indexes.push(p, p + 1, k, p, k, k - 1);
          }
        }
    // Close the thickness along the eaves and the two ends.
    const n = (up + 1) * (across + 1),
      strip = (list: number[], flip: boolean) => {
        const k = s.points.length / 3;
        for (const i of list)
          for (const o of [i, i + n]) {
            s.points.push(s.points[o * 3], s.points[o * 3 + 1], s.points[o * 3 + 2]);
            s.uv.push(0.02, 0.02);
          }
        for (let i = 1; i < list.length; i++) {
          const a = k + i * 2;
          if (flip) s.indexes.push(a - 2, a, a - 1, a - 1, a, a + 1);
          else s.indexes.push(a - 2, a - 1, a, a - 1, a + 1, a);
        }
      };
    strip(Array.from({ length: across + 1 }, (_, i) => i), false);
    strip(Array.from({ length: up + 1 }, (_, j) => j * (across + 1)), true);
    strip(Array.from({ length: up + 1 }, (_, j) => j * (across + 1) + across), false);
    return s.data();
  };
  const paint = hex(color);
  // The roof lies on the walls, so that posts and boards on them stay under it.
  b.stamp([at[0], at[1] + thick, at[2]], turn, [1, 1, 1], () => {
    const ridge = hip ? Math.max(0.05, width / 2 - half) : long;
    const main = face(long, reach, ridge);
    for (const side of [0, PI]) b.add(main, paint, [0, 0, 0], [1, 1, 1], skin, [0, side, 0]);
    if (hip) {
      const end = face(reach, long - ridge, 0.05);
      for (const s of [-1, 1]) b.add(end, paint, [s * ridge, 0, 0], [1, 1, 1], skin, [0, (s * PI) / 2, 0]);
    } else if (w.gable !== undefined) {
      const triangle = new T.ShapeGeometry(
        new T.Shape([new T.Vector2(-half, -thick), new T.Vector2(half, -thick), new T.Vector2(0, rise - thick)]),
      );
      const uv = triangle.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 2);
      for (const s of [-1, 1])
        b.add(triangle, hex(w.gable), [(s * width) / 2, 0, 0], [1, 1, 1], w.gableSkin ?? matte, [0, (s * PI) / 2, 0]);
    }
    b.cyl(darker(color, 0.74), [0, rise + 0.03, 0], 0.13, ridge * 2, 'x', matte, 8);
  });
}
export const gableRoof = (b: Batch, wish: RoofWish) => slopes(b, wish, false);
export const hipRoof = (b: Batch, wish: RoofWish) => slopes(b, wish, true);

export interface WindowWish {
  // Which way it faces: 0 is +z, the front of a building
  turn?: number;
  frame?: Color;
  // Panes across and up
  panes?: [number, number];
  shutters?: Color;
  sill?: boolean;
  curtains?: boolean;
  glass?: T.Material;
}
export function window(b: Batch, at: V, [w, h]: [number, number], wish: WindowWish = {}) {
  const { turn = 0, frame = 0xe9e2d0, panes = [2, 2], shutters, sill = true } = wish;
  b.stamp(at, turn, [1, 1, 1], () => {
    b.plane(0xffffff, [0, 0, 0.02], w, h, wish.glass ?? (wish.curtains ? curtains : pane));
    const t = Math.min(0.09, w * 0.09);
    for (const s of [-1, 1]) {
      b.box(frame, [(s * (w + t)) / 2, 0, 0.05], [t, h + t * 2, 0.13], satin);
      b.box(frame, [0, (s * (h + t)) / 2, 0.05], [w, t, 0.13], satin);
    }
    for (let i = 1; i < panes[0]; i++) b.box(frame, [(i / panes[0] - 0.5) * w, 0, 0.045], [t * 0.55, h, 0.05], satin);
    for (let i = 1; i < panes[1]; i++) b.box(frame, [0, (i / panes[1] - 0.5) * h, 0.045], [w, t * 0.55, 0.05], satin);
    if (sill) b.box(0xb3a893, [0, -h / 2 - t - 0.05, 0.12], [w + 0.34, 0.09, 0.3], matte);
    if (shutters !== undefined)
      for (const s of [-1, 1]) {
        const x = s * (w * 0.75 + t + 0.03);
        b.box(shutters, [x, 0, 0.05], [w * 0.5, h + t, 0.05], satin);
        for (let i = 0; i < 9; i++)
          b.box(shutters, [x, ((i + 0.5) / 9 - 0.5) * h * 0.9, 0.085], [w * 0.4, h * 0.062, 0.03], satin, [0.5, 0, 0]);
      }
  });
}
export interface DoorWish {
  turn?: number;
  color?: Color;
  frame?: Color;
  glazed?: boolean;
  double?: boolean;
}
// "at" is the middle of the threshold.
export function door(b: Batch, at: V, [w, h]: [number, number], wish: DoorWish = {}) {
  const { turn = 0, color = 0x4c3324, frame = 0xcabfa6, glazed = false, double = false } = wish;
  b.stamp(at, turn, [1, 1, 1], () => {
    for (const s of [-1, 1]) b.box(frame, [s * (w / 2 + 0.06), h / 2, 0.05], [0.12, h + 0.12, 0.14], satin);
    b.box(frame, [0, h + 0.05, 0.05], [w + 0.24, 0.12, 0.16], satin);
    const leaves = double ? [-0.25, 0.25] : [0];
    for (const x of leaves) {
      const lw = (double ? w / 2 : w) - 0.03;
      b.box(color, [x * w, h / 2, 0.03], [lw, h, 0.07], satin);
      if (glazed) b.plane(0xffffff, [x * w, h * 0.66, 0.07], lw * 0.72, h * 0.5, pane);
      else b.box(color, [x * w, h * 0.7, 0.075], [lw * 0.72, h * 0.36, 0.03], satin);
      b.box(color, [x * w, h * 0.24, 0.075], [lw * 0.72, h * 0.3, 0.03], satin);
      b.ball(0xcaa45a, [x * w + (x > 0 ? -1 : 1) * lw * 0.41, h * 0.47, 0.12], [0.045, 0.045, 0.045], metal);
    }
    b.box(0x9c9283, [0, -0.06, 0.24], [w + 0.4, 0.14, 0.6], matte);
  });
}
export interface SignWish {
  ink?: string;
  back?: string;
  turn?: number;
  serif?: boolean;
  // Readable from behind too
  both?: boolean;
}
export function sign(b: Batch, text: string, at: V, [w, h]: [number, number], wish: SignWish = {}) {
  const { ink = '#1d2126', back = '#f6f1e4', turn = 0, serif = false, both = false } = wish;
  const face = lettering(text, ink, back === 'none' ? '' : back, 'bold', serif);
  for (const side of both ? [0, PI] : [0])
    b.stamp(at, turn + side, [1, 1, 1], () => b.plane(0xffffff, [0, 0, 0.05], w, h, face));
  if (back !== 'none') b.box(back, at, [w + 0.08, h + 0.08, 0.07], satin, [0, turn, 0]);
}

export interface PlatformWish {
  // Between two tracks: an edge on both sides
  island?: boolean;
  // Which side of the track, seen along the place's direction
  side?: 'left' | 'right';
  length?: number;
  width?: number;
  // Above the rail. 0.38 is a country platform, 0.55 a modern one and 1.1 one for high-speed trains.
  height?: number;
  // Along the place, from its middle
  shift?: number;
  color?: Paint;
  edge?: Paint;
  line?: Paint | false;
  wall?: Paint;
}
export interface Platform extends Deck {
  // A point on the deck: metres along it from its middle, and from the track's edge inwards
  at: (along: number, inward: number) => { x: number; y: number; z: number };
  // Turn of something that looks at the track or stands along it
  toTrack: number;
  along: number;
  length: number;
}
export function platform(b: Batch, place: Place, wish: PlatformWish = {}): Platform {
  const { side = 'left', shift = 0, color = 0xb7ac98, edge = 0xd8d0bf, line = 0xf1ede0 } = wish;
  const s = side === 'left' ? -1 : 1,
    gap = 1.98,
    room = place.room[side];
  const length = Math.min(place.length, wish.length ?? place.length * 0.94);
  // Between two tracks a platform keeps clear of both.
  const island = !!wish.island && room < 60;
  const width = Math.max(1.6, Math.min(wish.width ?? (island ? Infinity : 5.2), room - gap * 2 + (room > 60 ? gap : 0)));
  const height = wish.height ?? 0.55;
  const top = place.y + height;
  const middle = gap + width / 2;
  const cx = place.x + place.dx * shift - place.dz * middle * s,
    cz = place.z + place.dz * shift + place.dx * middle * s;
  // Local x runs along the place, and local +z away from the track.
  const turn = place.turn + (s < 0 ? PI : 0);
  b.stamp([cx, top, cz], turn, [1, 1, 1], () => {
    const base = height + 0.95;
    wall(b, hex(wish.wall ?? 0x9d9384), [0, -base / 2 - 0.12, 0], [length - 0.1, base, width - 0.24], brick, undefined, 5);
    wall(b, hex(color), [0, -0.09, island ? 0 : 0.22], [length, 0.18, width - (island ? 0.88 : 0.44)], limestone, undefined, 3);
    // Copings
    const n = Math.round(length / 1.25);
    for (const s of island ? [-1, 1] : [-1]) {
      for (let i = 0; i < n; i++)
        b.round(hex(edge), [((i + 0.5) / n - 0.5) * length, -0.085, s * (width / 2 - 0.22)], [length / n - 0.02, 0.2, 0.44], 0.03, limestone);
      if (line !== false) b.box(hex(line), [0, 0.006, s * (width / 2 - 0.74)], [length - 0.4, 0.012, 0.11], matte);
    }
    for (const e of [-1, 1]) b.box(hex(edge), [(e * length) / 2 - e * 0.1, -0.085, 0], [0.22, 0.2, width], limestone);
  });
  const c = Math.cos(turn),
    d = Math.sin(turn);
  return {
    x: cx,
    y: top,
    z: cz,
    width: length,
    depth: width,
    turn,
    length,
    toTrack: turn + PI,
    along: turn,
    at(along, inward) {
      const v = inward - width / 2,
        u = along * (s < 0 ? -1 : 1);
      return { x: cx + c * u + d * v, y: top, z: cz - d * u + c * v };
    },
  };
}

export interface WiresWish {
  color?: Paint;
  // Contact wire above the rail
  height?: number;
  spacing?: number;
  // Only these lines. Default: all.
  lines?: string[];
  style?: 'pole' | 'lattice';
}
export function wires(b: Batch, track: TrackView, land: Land, wish: WiresWish, blocked: (x: number, z: number, r: number) => boolean) {
  const { height = 5.6, spacing = 26, style = 'pole' } = wish;
  const color = hex(wish.color ?? 0x7f8a86),
    copper = 0x5b4a3c;
  const poles: { x: number; z: number; r: number }[] = [];
  for (const line of track.lines) {
    if (wish.lines && !wish.lines.includes(line.id)) continue;
    const n = Math.max(1, Math.round(line.length / spacing));
    const hang: { p: OnTrack; off: number }[] = [];
    for (let i = 0; i <= n; i++) {
      const s = (line.length * i) / n;
      hang.push({ p: line.at(s), off: i % 2 ? 0.17 : -0.17 });
      if (i === n && n > 1) break;
      // Stand on the free side, away from other tracks, platforms and buildings.
      const spot = [2.75, -2.75, 3.3, -3.3, 4.2, -4.2]
        .map((off) => ({ off, p: line.beside(s, off) }))
        .find(
          ({ p }) =>
            track.near(p.x, p.z)!.distance > 2.35 &&
            track.edge(p.x, p.z) > 0.3 &&
            !blocked(p.x, p.z, 0.3) &&
            !poles.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 1.5),
        );
      if (!spot) continue;
      const { p, off } = spot,
        rail = line.at(s),
        // On a viaduct the mast stands on the deck's edge.
        foot = Math.max(land.at(p.x, p.z), rail.y - 1.4),
        top = rail.y + height + 1.7;
      if (track.lines.some((o) => o !== line && [...Array(3)].some((_, k) => {
        const q = track.near(p.x + (k - 1) * 0.5, p.z);
        return !!q && q.distance < 2.2 && q.y > rail.y + 3;
      }))) continue;
      poles.push({ x: p.x, z: p.z, r: 0.25 });
      b.stamp([p.x, 0, p.z], line.at(s).turn, [1, 1, 1], () => {
        const h = top - foot,
          to = -off;
        b.box(0x8f897d, [0, foot + 0.12, 0], [0.62, 0.5, 0.62], matte);
        if (style === 'lattice') {
          for (const x of [-1, 1]) for (const z of [-1, 1]) b.rod(color, [x * 0.16, foot, z * 0.16], [x * 0.09, top, z * 0.09], 0.035, satin, 4);
          for (let k = 0; k < Math.round(h / 0.7); k++) {
            const y = foot + 0.3 + k * 0.7,
              r = 0.16 - 0.07 * (k * 0.7) / h;
            for (const z of [-1, 1]) b.rod(color, [-r, y, z * r], [r, y + 0.7, z * r], 0.018, satin, 4);
          }
        } else b.cyl(color, [0, foot + h / 2, 0], 0.12, h, 'y', satin, 10, 0.085);
        const wire = rail.y + height;
        b.rod(color, [0, wire + 1.25, 0], [0, wire + 1.05, to], 0.034, satin, 6);
        b.rod(color, [0, wire + 0.35, 0], [0, wire + 1.05, to], 0.03, satin, 6);
        b.rod(color, [0, wire + 0.35, 0], [0, wire + 0.05, to * 0.98], 0.022, satin, 5);
        for (const [y, z] of [[1.25, 0.1], [0.35, 0.1]]) b.cyl(0x6d3f2c, [0, wire + y, Math.sign(to) * (z + 0.12)], 0.075, 0.24, 'z', enamel, 8);
      });
    }
    // The contact wire and the one that carries it
    const point = ({ p, off }: (typeof hang)[number], y: number): V => [p.x - p.dz * off, p.y + y, p.z + p.dx * off];
    for (let i = 1; i < hang.length; i++) {
      const steps = Math.max(3, Math.round(spacing / 6)),
        s0 = (line.length * (i - 1)) / n,
        s1 = (line.length * i) / n;
      let low = point(hang[i - 1], height),
        high = point(hang[i - 1], height + 1.05);
      for (let k = 1; k <= steps; k++) {
        const t = k / steps,
          at = { p: line.at(s0 + (s1 - s0) * t), off: hang[i - 1].off + (hang[i].off - hang[i - 1].off) * t };
        const a = point(at, height),
          c = point(at, height + 1.05 - 0.62 * 4 * t * (1 - t));
        b.rod(copper, low, a, 0.014, metal, 4);
        b.rod(copper, high, c, 0.012, metal, 4);
        if (k < steps) b.rod(copper, a, c, 0.008, metal, 3);
        [low, high] = [a, c];
      }
    }
  }
  return poles;
}

export interface RoadWish {
  color?: Paint;
  // Kerb or verge along both sides
  edge?: Paint | false;
  // White line in the middle
  line?: Paint | false;
  skin?: T.Material;
}
// Cut off what would hang over the edge of the table.
export const onTable = (outline: [number, number][]) => ({
  common: `bool kOnTable(vec2 p){
    vec2 a[${outline.length}]=vec2[${outline.length}](${outline.map(([x, z]) => `vec2(${x.toFixed(3)},${z.toFixed(3)})`).join(',')});
    bool on=false;
    for(int i=0,j=${outline.length - 1};i<${outline.length};j=i++)
      if((a[i].y>p.y)!=(a[j].y>p.y)&&p.x<(a[j].x-a[i].x)*(p.y-a[i].y)/(a[j].y-a[i].y)+a[i].x) on=!on;
    return on;
  }`,
  cut: 'if(!kOnTable(kPos.xz)) discard;',
});

export function road(out: T.Object3D, track: TrackView, land: Land, path: Path, wish: RoadWish = {}) {
  const { color = 0x6b6762, edge = 0xa79f90, line = false } = wish;
  const s = new Surface(),
    n = 8,
    half = path.width / 2,
    main = rgb(color),
    rim = edge === false ? main : rgb(edge),
    mark = line === false ? main : rgb(line);
  const planks = new Batch(),
    table = onTable(track.outline);
  let crossed = -99;
  const strip = [-1, -0.9, -0.55, -0.03, 0.03, 0.55, 0.9, 1];
  path.points.forEach((p, i) => {
    strip.forEach((o, j) => {
      const x = p.x - p.dz * o * half,
        z = p.z + p.dx * o * half;
      const near = track.near(x, z, 4);
      let y = land.at(x, z) + crown(Math.abs(o));
      if (near && Math.abs(near.y - y) < 1.6)
        y += (near.y - 0.085 - y) * (1 - Math.min(1, Math.max(0, (near.distance - 1.9) / 1.9)));
      s.points.push(x, y, z);
      s.uv.push((o * half) / 4, p.s / 4);
      const outer = Math.abs(o) > 0.88,
        dash = Math.abs(o) < 0.1 && p.s % 6 < 3;
      s.tints.push(...(outer ? rim : dash ? mark : main));
      if (i && j) {
        const k = i * n + j;
        s.indexes.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
      }
    });
    const near = track.near(p.x, p.z, 3);
    if (near && near.distance < 0.5 && Math.abs(near.y - land.at(p.x, p.z)) < 1.5 && p.s - crossed > 4) {
      crossed = p.s;
      const line = track.lines.find((l) => l.id === near.line);
      // A road can't cross the pit of a turntable. The kit reports that.
      if (!line) return;
      const hit = line.at(near.at);
      planks.stamp([hit.x, hit.y - 0.09, hit.z], hit.turn, [1, 1, 1], () => {
        for (const z of [-1.7, -1.35, -1.0, -0.42, 0, 0.42, 1.0, 1.35, 1.7])
          planks.box(z % 0.7 ? 0x5a4736 : 0x66513d, [0, 0, z], [path.width * 0.96, 0.12, 0.33], matte);
      });
    }
  });
  const skin = wish.skin ?? dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: T.DoubleSide }), {
    common: table.common,
    color: table.cut + 'diffuseColor.rgb*=.86+.2*kNoise(kPos.xz*1.7)+.12*kNoise(kPos.xz*11.)*kSeen(.09);',
    normal: 'normal=kBump(normal,kNoise(kPos.xz*13.)*.012*kSeen(.08),1.);',
  });
  const mesh = new T.Mesh(s.data(), skin);
  mesh.name = 'Road';
  mesh.receiveShadow = true;
  out.add(mesh);
  planks.build(out, 'Level crossing');
}

export interface WaterWish {
  y: number;
  color?: Paint;
  // Color where the light goes through, near the bank
  shallow?: Paint;
  // Size and speed of the ripples. 0 is a still pond.
  ripples?: number;
  // Metres per second along x and z
  flow?: [number, number];
}
export function water(shape: [number, number][] | Path, wish: WaterWish, track: TrackView, land: Land) {
  const { y, color = 0x27545c, shallow = 0x5a7f78, ripples = 1, flow = [0.25, 0.1] } = wish;
  if (!Array.isArray(flow)) throw Error('flow must be [x, z] in metres per second.');
  let g: T.BufferGeometry, outline: [number, number][];
  if (Array.isArray(shape)) {
    outline = shape;
    const plan = new T.Shape(shape.map(([x, z]) => new T.Vector2(x, -z)));
    g = new T.ShapeGeometry(plan);
    g.rotateX(-PI / 2);
  } else {
    const half = shape.width / 2,
      s = new Surface(),
      [first, last] = [shape.points[0], shape.points.at(-1)!];
    // A lake or fjord ends in a bay, not in a straight line.
    const bay = (p: Path['points'][number], way: number) =>
      Math.hypot(first.x - last.x, first.z - last.z) < 1
        ? []
        : [0.25, 0.5, 0.7, 0.85, 0.95, 0.995].map((t) => ({
            ...p,
            x: p.x + p.dx * way * half * t,
            z: p.z + p.dz * way * half * t,
            half: half * Math.sqrt(1 - t * t),
          }));
    const rows = [...bay(first, -1).reverse(), ...shape.points.map((p) => ({ ...p, half })), ...bay(last, 1)];
    const side = (o: number) => rows.map((p) => [p.x - p.dz * o * p.half, p.z + p.dx * o * p.half] as [number, number]);
    const [left, right] = [side(-1), side(1)];
    rows.forEach((p, i) => {
      for (const [j, [x, z]] of [left[i], right[i]].entries()) {
        s.points.push(x, 0, z);
        s.uv.push(j, p.s);
      }
      const k = i * 2;
      if (i) s.indexes.push(k - 2, k - 1, k, k - 1, k + 1, k);
    });
    g = s.data();
    outline = [...left, ...right.reverse()];
  }
  const normals = g.getAttribute('normal');
  for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 1, 0);
  g.translate(0, y, 0);
  const table = onTable(track.outline);
  const skin = dress(
    new T.MeshStandardMaterial({ color: tint.setRGB(...rgb(color)).clone(), roughness: 0.09, metalness: 0.2, side: T.DoubleSide, envMapIntensity: 1.25 }),
    {
      uniforms: {
        waterShallow: new T.Color(...rgb(shallow)),
        waterFlow: new T.Vector2(...flow),
        waterRipples: ripples,
      },
      common: table.common + `float waterHeight(vec2 p){
        vec2 q=p-waterFlow*kTime;
        return kNoise(q*1.1+kNoise(p*.6-kTime*.12)*1.4)*.6+kNoise(q*2.9+vec2(-kTime*.31,kTime*.22))*.28*kSeen(.34)+kNoise(q*7.3+vec2(kTime*.6,-kTime*.4))*.12*kSeen(.14);
      }`,
      color: table.cut + `
        float glance=1.-abs(dot(normalize(vViewPosition),normalize(mat3(viewMatrix)*vec3(0.,1.,0.))));
        diffuseColor.rgb=mix(waterShallow,diffuseColor.rgb,.45+.55*kFbm(kPos.xz*.16+3.)*(1.-.4*glance));`,
      normal: `normal=kBump(normal,waterHeight(kPos.xz)*.085*waterRipples,1.);`,
      rough: `roughnessFactor=mix(roughnessFactor,.34,1.-kSeen(.5));`,
    },
  );
  const mesh = new T.Mesh(g, skin);
  mesh.name = 'Water';
  mesh.receiveShadow = true;
  // Where the table's edge cuts the water you look into it from the side.
  const cut = new Surface(),
    deep = rgb(color);
  track.outline.forEach(([ax, az], n) => {
    const [bx, bz] = track.outline[(n + 1) % track.outline.length],
      steps = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.4));
    let open = false;
    for (let i = 0; i <= steps; i++) {
      const x = ax + ((bx - ax) * i) / steps,
        z = az + ((bz - az) * i) / steps,
        bed = Math.min(y, land.at(x, z));
      const wet = inside(outline, x, z);
      if (wet || open) {
        const k = cut.points.length / 3;
        cut.points.push(x, bed - 0.05, z, x, y, z);
        cut.tints.push(...deep.map((c) => c * 0.45), ...deep);
        if (open) cut.indexes.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
      open = wet;
    }
  });
  if (cut.indexes.length) {
    const side = new T.Mesh(cut.data(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, side: T.DoubleSide }));
    side.name = 'Water edge';
    mesh.add(side);
  }
  return { mesh, outline };
}

export interface FenceWish {
  style?: 'post' | 'picket' | 'wall' | 'hedge' | 'railing';
  height?: number;
  color?: Paint;
}
export function fence(b: Batch, land: Land, path: Path, wish: FenceWish = {}) {
  const { style = 'post' } = wish,
    height = wish.height ?? { post: 1.1, picket: 0.95, wall: 0.9, hedge: 1.2, railing: 1.05 }[style],
    color = hex(wish.color ?? { post: 0x7b6348, picket: 0xe9e4d6, wall: 0x9a9183, hedge: 0x4d6a34, railing: 0x343a3c }[style]);
  const gap = { post: 2.1, picket: 1.4, wall: 1.4, hedge: 1.4, railing: 1.4 }[style];
  let last = path.points[0];
  for (const p of path.points.slice(1)) {
    if (p.s - last.s < gap && p !== path.points.at(-1)) continue;
    const a: V = [last.x, land.at(last.x, last.z), last.z],
      c: V = [p.x, land.at(p.x, p.z), p.z];
    const run = Math.hypot(c[0] - a[0], c[2] - a[2]),
      turn = -Math.atan2(c[2] - a[2], c[0] - a[0]),
      rise = Math.atan2(c[1] - a[1], run);
    const mid: V = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
    last = p;
    if (style === 'wall' || style === 'hedge') {
      const thick = style === 'wall' ? 0.42 : 0.75;
      if (style === 'wall') {
        wall(b, color, [mid[0], mid[1] + height / 2 - 0.2, mid[2]], [run + 0.06, height + 0.4, thick], brick, [0, turn, rise], 4);
        b.box(darker(color, 1.15), [mid[0], mid[1] + height + 0.04, mid[2]], [run + 0.08, 0.1, thick + 0.12], limestone, [0, turn, rise]);
      } else
        for (let i = 0; i < 9; i++) {
          const u = (((i * 0.618) % 1) - 0.5) * run,
            y = height * (0.3 + 0.62 * ((i * 0.38) % 1));
          b.stone(
            darker(color, 0.75 + 0.5 * ((i * 0.77) % 1)),
            [mid[0] + Math.cos(turn) * u, mid[1] + y, mid[2] - Math.sin(turn) * u],
            [0.42, 0.34, thick * 0.55],
            matte,
            [i, i * 2, i * 3],
          );
        }
      continue;
    }
    b.box(color, [a[0], a[1] + height / 2 - 0.1, a[2]], style === 'railing' ? [0.06, height + 0.2, 0.06] : [0.12, height + 0.25, 0.12], style === 'railing' ? satin : matte, [0, turn, 0]);
    const rails = style === 'picket' ? [0.3, 0.75] : style === 'railing' ? [0.12, 0.98] : [0.42, 0.88];
    for (const y of rails) b.box(color, [mid[0], mid[1] + y * height, mid[2]], [run, style === 'railing' ? 0.045 : 0.09, 0.045], style === 'railing' ? satin : matte, [0, turn, rise]);
    if (style !== 'post')
      for (let i = 0; i < 8; i++) {
        const u = ((i + 0.5) / 8 - 0.5) * run,
          y = mid[1] + (u / run) * (c[1] - a[1]);
        b.box(color, [mid[0] + Math.cos(turn) * u, y + height * 0.52, mid[2] - Math.sin(turn) * u], style === 'picket' ? [0.09, height * 0.92, 0.025] : [0.022, height * 0.86, 0.022], style === 'picket' ? matte : satin, [0, turn, 0]);
      }
  }
}

// Space inside a skin of triangles, less than zero when they face inwards. The two open ends
// count as if they were closed.
function volume({ points: p, indexes }: Surface) {
  let sum = 0;
  const mid = [0, 1, 2].map((k) => p.reduce((all, v, i) => (i % 3 === k ? all + v : all), 0) / (p.length / 3));
  for (let i = 0; i < indexes.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => p[indexes[i + k] * 3 + j] - mid[j]));
    sum += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return sum;
}

// Join rings of points, each with the same number of corners, into a smooth skin:
// a train's nose, a boat, a vase, a dome.
export function loft(rings: V[][], paint: Paint | ((ring: number, corner: number, at: V) => Paint), closed = true) {
  const s = new Surface(),
    n = rings[0].length + (closed ? 1 : 0);
  rings.forEach((ring, i) => {
    if (ring.length !== rings[0].length) throw Error('Every ring of a loft needs the same number of points.');
    for (let j = 0; j < n; j++) {
      const p = ring[j % ring.length];
      s.points.push(...p);
      s.uv.push(j / (n - 1), i / (rings.length - 1));
      s.tints.push(...rgb(typeof paint === 'function' ? (paint(i, j % ring.length, p) as Paint) : paint));
      if (i && j) {
        const k = i * n + j;
        s.indexes.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
      }
    }
  });
  // The rings may run either way round. Turn the skin so that it faces outwards.
  if (closed && volume(s) < 0) for (let i = 0; i < s.indexes.length; i += 3) [s.indexes[i], s.indexes[i + 1]] = [s.indexes[i + 1], s.indexes[i]];
  const g = s.data();
  if (closed) {
    // One smooth normal where the ring closes
    const normal = g.getAttribute('normal'),
      a = new T.Vector3(),
      c = new T.Vector3();
    for (let i = 0; i < rings.length; i++) {
      a.fromBufferAttribute(normal, i * n)
        .add(c.fromBufferAttribute(normal, i * n + n - 1))
        .normalize();
      normal.setXYZ(i * n, a.x, a.y, a.z);
      normal.setXYZ(i * n + n - 1, a.x, a.y, a.z);
    }
  }
  return g;
}
