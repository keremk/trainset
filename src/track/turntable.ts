// How a turntable looks: a round pit that stays where it is, and the bridge that turns in it.
// All sizes are millimetres on the table, with 0 at the top of the rails.
import * as T from 'three';
import { Batch, blackIron, matte, metal, satin, warm, type V } from '../render/kit.ts';
import { tagged } from '../render/season-kinds.ts';
import { random, TAU } from '../math.ts';
import { pebbles } from '../world/materials.ts';
import type { Turntable } from './network.ts';
import { turntable } from './parts.ts';
import { pit, type TurntableLook } from './pit.ts';

const reach = turntable.deck / 2;

// A ring between two circles, flat or upright. It faces up, or to the pivot, if it goes inwards or down.
function ring(from: [number, number], to: [number, number]) {
  return new T.LatheGeometry([new T.Vector2(...from), new T.Vector2(...to)], 120);
}
function shades(color: number) {
  const c = new T.Color(color);
  return (by: number) => c.clone().multiplyScalar(by).getHex();
}

// "foot" is where the land outside or the board is lowest.
export function drawPit(parent: T.Object3D, table: Turntable, foot: number, look: TurntableLook = {}) {
  const { lining = 'stone' } = look,
    walls = shades(look.walls ?? { stone: 0x8f887c, brick: 0x8a4f3a, concrete: 0xa09c93 }[lining]),
    { x, y, z } = table,
    // A table without a landscape has no room below its surface.
    floor = Math.max(y - pit.depth, foot) - y,
    b = new Batch(),
    rnd = random(311),
    stone = tagged(matte.clone(), 'track'),
    bed = tagged(pebbles(), 'track');
  bed.color.setHex(look.floor ?? 0x8a8276);
  const disc = new T.CircleGeometry(pit.wall + 2, 96),
    at = disc.getAttribute('position'),
    uv = disc.getAttribute('uv');
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 56, at.getY(i) / 56);
  b.add(disc, 0xffffff, [0, floor, 0], [1, 1, 1], bed, [-Math.PI / 2, 0, 0]);
  // Courses of blocks in front of dark joints
  const top = -pit.paving - 2.2,
    high = top - floor,
    [size, tall] = { stone: [11, 3.7], brick: [5.4, 1.9], concrete: [28, 40] }[lining],
    courses = Math.max(1, Math.round(high / tall)),
    n = Math.round((TAU * pit.wall) / size),
    h = high / courses;
  b.add(ring([pit.wall + 1, top], [pit.wall + 1, floor]), walls(0.42), [0, 0, 0], [1, 1, 1], stone);
  for (let row = 0; row < courses; row++)
    for (let i = 0; i < n; i++) {
      const a = ((i + (row % 2) / 2) * TAU) / n;
      b.box(
        walls(0.78 + rnd() * 0.34),
        [Math.cos(a) * (pit.wall + 2), floor + (row + 0.5) * h, Math.sin(a) * (pit.wall + 2)],
        [4, h - 0.28, (TAU * pit.wall) / n - 0.3],
        stone,
        [0, -a, 0],
      );
    }
  const stones = 72;
  for (let i = 0; i < stones; i++) {
    const a = (i * TAU) / stones;
    b.box(walls(1.02 + rnd() * 0.2), [Math.cos(a) * (pit.wall + 3.5), -pit.paving - 1.1, Math.sin(a) * (pit.wall + 3.5)], [7.4, 2.2, (TAU * (pit.wall + 3.5)) / stones - 0.35], stone, [0, -a, 0]);
  }
  b.add(ring([pit.edge, -pit.paving - 0.5], [pit.wall + 1, -pit.paving - 0.5]), walls(0.74), [0, 0, 0], [1, 1, 1], stone);
  b.add(ring([pit.edge, Math.min(foot - y, floor) - 2], [pit.edge, -pit.paving - 0.5]), walls(0.6), [0, 0, 0], [1, 1, 1], stone);
  // The bearing in the middle, and the round rail for the wheels under the ends of the bridge
  b.cyl(walls(0.95), [0, floor + 1.2, 0], 17, 2.4, 'y', stone, 40);
  b.cyl(0x34373a, [0, floor + 3.2, 0], 9, 2.4, 'y', blackIron, 32, 7.5);
  for (let i = 0; i < 90; i++) {
    const a = (i * TAU) / 90;
    b.box(0x4a3a2d, [Math.cos(a) * wheels, floor + 0.35, Math.sin(a) * wheels], [9, 0.9, 2.6], stone, [0, -a, 0]);
  }
  b.add(ring([wheels + 0.8, floor + 2.3], [wheels - 0.8, floor + 2.3]), 0xb7ada0, [0, 0, 0], [1, 1, 1], metal);
  b.add(ring([wheels + 0.8, floor + 0.7], [wheels + 0.8, floor + 2.3]), 0x6a4a36, [0, 0, 0], [1, 1, 1], satin);
  b.add(ring([wheels - 0.8, floor + 2.3], [wheels - 0.8, floor + 0.7]), 0x6a4a36, [0, 0, 0], [1, 1, 1], satin);
  const group = b.build(parent, table.name + ' pit');
  group.position.set(x, y, z);
  return floor;
}
const wheels = 119;

// The bridges of a layout, in the places where src/play/bridge.ts has turned them
export class Turning {
  private bridges: { table: Turntable; root: T.Group }[];
  constructor(bridges: { table: Turntable; root: T.Group }[]) {
    this.bridges = bridges;
    this.update();
  }
  // How far the ends of the bridges went, in millimetres on the table
  update() {
    let far = 0;
    for (const { table, root } of this.bridges) {
      const { yaw } = table.deck.parts[0].start,
        by = Math.atan2(Math.sin(-yaw - root.rotation.y), Math.cos(-yaw - root.rotation.y));
      root.position.set(table.x, table.y, table.z);
      root.rotation.y += by;
      far = Math.max(far, Math.abs(by) * reach);
    }
    return far;
  }
}

// The bridge lies along x, with its far end at +x.
export function drawBridge(table: Turntable, floor: number, look: TurntableLook = {}) {
  const b = new Batch(),
    rnd = random(97),
    steel = shades(look.bridge ?? 0x46544d),
    planks = shades(look.planks ?? 0x7a6350),
    boards = tagged(matte.clone(), 'track'),
    deep = Math.min(16, -floor - 5);
  const root = new T.Group();
  root.name = table.name + ' bridge';
  // Boards that follow the round wall at both ends
  const wide = (x: number) => Math.min(24, Math.sqrt(Math.max(0, (reach + 0.4) ** 2 - x * x)));
  for (let x = -reach + 1.6; x < reach; x += 3.1) {
    const w = wide(Math.abs(x) + 1.3);
    b.box(planks(0.8 + rnd() * 0.4), [x, -3.9, 0], [2.8, 1.3, w * 2], boards);
  }
  for (const k of [-1, 1]) {
    const z = k * 8.9;
    b.box(0xd9cfc1, [0, -0.5, z], [turntable.deck - 0.8, 1, 1.3], metal);
    b.box(0x7a5a44, [0, -1.8, z], [turntable.deck - 0.8, 1.7, 0.7], satin);
    b.box(0x5d4636, [0, -3, z], [turntable.deck - 0.8, 0.6, 2.4], satin);
    // A plate girder that is deepest in the middle
    const side = new T.Shape(),
      end = reach - 3,
      low = -4.5 - deep;
    side.moveTo(-end, -4.5);
    side.lineTo(end, -4.5);
    side.lineTo(end, -4.5 - deep * 0.5);
    side.lineTo(end * 0.62, low);
    side.lineTo(-end * 0.62, low);
    side.lineTo(-end, -4.5 - deep * 0.5);
    side.closePath();
    const plate = new T.ExtrudeGeometry(side, { depth: 1, bevelEnabled: false });
    b.add(plate, steel(1), [0, 0, k * 13 - 0.5], [1, 1, 1], satin);
    b.box(steel(1.12), [0, -4.9, k * 13], [end * 2, 0.9, 4.4], satin);
    b.box(steel(0.86), [0, low + 0.3, k * 13], [end * 1.24, 0.8, 4.4], satin);
    for (const e of [-1, 1])
      b.rod(steel(0.86), [e * end * 0.62, low + 0.3, k * 13], [e * end, -4.5 - deep * 0.5, k * 13], 0.9, satin, 6);
    for (let i = -9; i <= 9; i++) {
      const x = (i * end) / 9.4,
        lower = Math.abs(x) < end * 0.62 ? low : low + ((Math.abs(x) - end * 0.62) / (end * 0.38)) * deep * 0.5;
      b.box(steel(0.94), [x, (lower - 4.5) / 2, k * 13.9], [0.9, -4.5 - lower, 1.7], satin);
      // Brackets carry the walkway.
      b.rod(steel(0.8), [x, -4.9, k * 22.6], [x, Math.max(lower, -11), k * 13.6], 0.55, satin, 5);
    }
    // Handrails end where the round wall begins.
    const last = 112;
    for (let i = 0; i <= 14; i++) {
      const x = -last + (i * 2 * last) / 14;
      if (look.cabin !== false && k > 0 && x > hut.x - 11 && x < hut.x + 11) continue;
      b.rod(0xd8d3c6, [x, -4, k * 23.4], [x, 8.6, k * 23.4], 0.42, satin, 5);
    }
    const rails: [number, number][] = look.cabin !== false && k > 0 ? [[-last, hut.x - 9.5], [hut.x + 9.5, last]] : [[-last, last]];
    for (const [from, to] of rails)
      for (const y of [4.4, 8.6]) b.rod(0xd8d3c6, [from, y, k * 23.4], [to, y, k * 23.4], 0.42, satin, 5);
    // The wheels that carry the ends
    for (const e of [-1, 1]) {
      const low = floor + 2.3,
        r = Math.min(4, (-4.5 - deep * 0.5 - low) / 2 + 0.8);
      const a = Math.asin((k * 9) / wheels),
        at: V = [e * Math.cos(a) * wheels, low + r, k * 9];
      b.add(new T.CylinderGeometry(r, r, 2, 20), 0x2e3133, at, [1, 1, 1], blackIron, [0, e * -a, Math.PI / 2]);
      b.box(steel(0.8), [at[0], low + r + 1.4, at[2]], [4.4, 2.4, 6.6], satin);
    }
  }
  for (let i = -5; i <= 5; i++) b.box(steel(0.75), [(i * reach) / 5.6, -6.6, 0], [1.4, 3.2, 26], satin);
  b.cyl(0x2e3133, [0, floor + 6, 0], 7, Math.max(2, -4.5 - deep - floor + 3), 'y', blackIron, 28);
  if (look.cabin !== false) cabin(b, shades(look.cabin ?? 0x7b4b36), steel);
  if (look.gantry) gantry(b, steel);
  b.build(root, root.name);
  root.traverse((o) => {
    o.castShadow = o.receiveShadow = o instanceof T.Mesh;
  });
  return root;
}
// The driver's cabin stands beside the track, clear of every train.
const hut = { x: -38, z: 34 };
function cabin(b: Batch, walls: (by: number) => number, steel: (by: number) => number) {
  const { x, z } = hut;
  b.box(steel(0.9), [x, -4.6, z - 1], [22, 1.6, 22], satin);
  for (const k of [-1, 1]) b.rod(steel(0.8), [x + k * 8, -5, z + 8], [x + k * 8, -11, 14], 0.8, satin, 6);
  b.box(walls(1), [x, 1.4, z], [17, 10.4, 17], matte);
  for (let i = -3; i <= 3; i++)
    for (const k of [-1, 1]) {
      b.box(walls(0.82), [x + i * 2.4, 1.4, z + k * 8.55], [0.3, 10, 0.2], matte);
      b.box(walls(0.82), [x + k * 8.55, 1.4, z + i * 2.4], [0.2, 10, 0.3], matte);
    }
  // Windows all round, so that the driver sees every track
  b.box(0xffffff, [x, 11.4, z], [15.6, 9.2, 15.6], warm);
  for (const i of [-1, 0, 1])
    for (const k of [-1, 1]) {
      b.box(0xe8e1d0, [x + i * 8, 11.4, z + k * 8], [1, 9.8, 1], matte);
      b.box(0xe8e1d0, [x + k * 8, 11.4, z + i * 8], [1, 9.8, 1], matte);
    }
  b.box(0xe8e1d0, [x, 6.9, z], [17.6, 0.9, 17.6], matte);
  b.box(0xe8e1d0, [x, 16.2, z], [17.6, 0.9, 17.6], matte);
  b.add(new T.CylinderGeometry(3, 15.4, 5, 4, 1), 0x4a4f50, [x, 19, z], [1, 1, 1], satin, [0, Math.PI / 4, 0]);
  b.cyl(0x35383a, [x + 4, 22, z + 3], 1.1, 6, 'y', blackIron, 10);
}
function gantry(b: Batch, steel: (by: number) => number) {
  const top = 64;
  for (const k of [-1, 1])
    for (const x of [-3, 3]) {
      b.rod(steel(1), [x, -5, k * 25.5], [x * 0.7, top - 8, k * 25.5], 0.75, satin, 6);
      b.rod(steel(1), [x * 0.7, top - 8, k * 25.5], [x * 0.5, top, k * 12], 0.75, satin, 6);
      b.rod(steel(1), [x * 0.5, top, k * 12], [x * 0.5, top + 2, 0], 0.75, satin, 6);
    }
  for (const k of [-1, 1]) for (let y = 2; y < top - 10; y += 9) b.rod(steel(0.85), [-3, y, k * 25.5], [3, y + 9, k * 25.5], 0.45, satin, 5);
  b.cyl(0x34373a, [0, top + 6, 0], 3.4, 7, 'y', blackIron, 18);
  for (const y of [3.6, 6.2, 8.6]) b.cyl(0xb37245, [0, top + y, 0], 3.9, 0.7, 'y', metal, 18);
}
