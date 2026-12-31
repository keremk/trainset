import type { Scene } from 'three';
import { Batch, PI, matte, metal, satin, snowCap, enamel, blackIron, lettering, type V } from '../render/kit.ts';
import { piste, type Snowfield } from './terrain.ts';
import { travel, type Travel } from '../motion/motions.ts';

const red = 0xc50c26,
  white = 0xe6edf3,
  rubber = 0x20272f,
  steel = 0x56636b;
function gondola(b: Batch) {
  // Passenger capsule, glazed band, door seal, bumper, roof vents and hanger.
  b.round(red, [0, 0.411, 0], [1.874, 0.822, 1.682], 0.29, enamel);
  b.round(0x16283a, [0, 1.226, 0], [1.895, 1.229, 1.71], 0.262, satin);
  b.round(red, [0, 1.913, 0], [1.842, 0.369, 1.656], 0.142, enamel);
  b.round(rubber, [0, 0.128, 0], [1.762, 0.166, 1.516], 0.078);
  b.round(white, [0, 2.073, 0], [1.558, 0.114, 1.37], 0.053, snowCap);
  for (const d of [-1, 1]) {
    b.round(0x293f4c, [0, 1.214, d * 0.854], [1.472, 0.944, 0.039], 0.017, satin);
    b.box(white, [0, 1.627, d * 0.879], [1.276, 0.033, 0.011], satin);
    b.box(rubber, [d * 0.917, 1.203, 0], [0.063, 1.246, 0.086]);
    b.box(white, [d * 0.936, 0.573, 0], [0.023, 0.053, 1.187]);
    for (const s of [-1, 1]) {
      b.box(rubber, [s * 0.731, 1.203, d * 0.809], [0.075, 1.121, 0.076], matte, [0, 0.54 * s * d, 0]);
      b.round(0x2d4556, [d * 0.946, 1.211, s * 0.32], [0.021, 0.914, 0.512], 0.009, satin);
      b.box(rubber, [d * 0.929, 1.22, s * 0.614], [0.046, 1.115, 0.047]);
    }
    b.box(white, [0, 0.444, d * 0.845], [0.276, 0.093, 0.017]);
    b.box(white, [0, 0.444, d * 0.845], [0.093, 0.276, 0.018]);
  }
  b.box(rubber, [0, 2.133, 0], [0.24, 0.088, 0.831], blackIron);
  b.pipe(
    steel,
    [
      [0, 2.122, 0],
      [0.24, 2.315, 0],
      [0.24, 2.97, 0],
      [0, 3.374, 0],
    ],
    0.064,
    metal,
  );
  b.rod(steel, [0.24, 2.382, 0], [0, 2.15, 0.332], 0.036);
  b.cyl(rubber, [0, 3.374, 0], 0.086, 0.468, 'z', blackIron);
  b.cyl(steel, [0, 3.374, 0], 0.106, 0.151, 'z', metal);
}

function cableway(b: Batch, field: Snowfield) {
  const stations = [
    [15.98, 22.102],
    [33.51, 17.402],
    [52.282, 10.826],
  ];
  const x = -61.338,
    span = 1.491;
  for (const [z, y] of stations) {
    const h = field.at(x, z).y;
    const end = z !== stations[1][0];
    field.fixtures.push({ x, z, r: end ? 1.626 : 0.467 });
    b.cyl(0x8e8782, [x, h + 0.29, z], 0.579, 1.46, 'y', matte, 8);
    b.cyl(steel, [x, h + (y - h - 0.543) / 2, z], 0.337, y - h - 0.537, 'y', satin, 10, 0.175);
    b.box(steel, [x, y - 0.669, z], [3.52, 0.279, 0.424], satin);
    if (end) {
      b.cyl(rubber, [x, y, z], span, 0.19, 'y', blackIron, 32);
      b.round(red, [x, y + 0.284, z], [3.328, 0.655, 3.526], 0.265, enamel);
      b.round(white, [x, y + 0.602, z], [3.206, 0.185, 3.376], 0.086, snowCap);
      b.plane(0xffffff, [x, y + 0.284, z + 1.768], 1.998, 0.424, lettering('BERNINA', '#fafafa'));
    }
    for (const d of [-1, 1]) {
      const a = x + d * span;
      b.rod(steel, [x, y - 1.566, z], [a, y - 0.63, z], 0.087, satin);
      b.box(rubber, [a, y - 0.344, z], [0.188, 0.286, 1.31]);
      for (const delta of [-0.516, -0.168, 0.168, 0.516]) {
        b.cyl(0x292931, [a, y - 0.157, z + delta], 0.166, 0.218, 'x', blackIron, 12);
        b.cyl(0x89949c, [a, y - 0.157, z + delta], 0.098, 0.246, 'x', metal, 10);
      }
    }
  }
  // Where the cable is on one side, from the top station to the bottom one
  const rope: V[][] = [];
  for (const s of [-1, 1]) {
    const line: V[] = [];
    rope.push(line);
    for (let i = 1; i < stations.length; i++) {
      const [a, u] = stations[i - 1],
        [c, v] = stations[i];
      const pt = (t: number): V => [
        x + s * span,
        u + (v - u) * t - t * (1 - t) * 1.624,
        a + (c - a) * t,
      ];
      const n = 14;
      for (let j = 0; j < n; j++) b.rod(rubber, pt(j / n), pt((j + 1) / n), 0.029, matte, 6);
      for (let j = i > 1 ? 1 : 0; j <= n * 2; j++) line.push(pt(j / (n * 2)));
    }
  }
  // Down on one side, round the wheel, and up on the other
  const wheel = ([z, y]: number[], from: number): V[] =>
    Array.from({ length: 11 }, (_, i) => [x + span * Math.cos(from + ((i + 1) * PI) / 12), y, z + span * Math.sin(from + ((i + 1) * PI) / 12)]);
  const path = [...rope[1], ...wheel(stations[2], 0), ...rope[0].reverse(), ...wheel(stations[0], PI)].map(([u, y, z]): V => [u, y - 3.374, z]);
  const cabins = 6;
  for (let i = 0; i < cabins; i++)
    b.move({ does: 'travel', path, closed: true, speed: 1.7, start: (i + 0.35) / cabins }, () =>
      // They swing a little on the cable.
      b.move({ does: 'sway', at: [0, 3.374, 0], axis: 'z', angle: 0.035, seconds: 3.4 + i * 0.23 }, () => gondola(b)),
    );
}

export function skiRun(scene: Scene, field: Snowfield) {
  const b = new Batch();
  cableway(b, field);
  for (let i = 0; i < 8; i++) {
    const z = 18.896 + i * 4.417,
      d = i % 2 === 0 ? 1 : -1;
    const x = piste(z) + d * (d > 0 ? 3.645 : 2.762);
    const y = field.at(x, z).y;
    const col = d > 0 ? 0xc41025 : 0x03569d;
    for (const s of [-1, 1]) {
      const px = x + s * 0.585;
      field.fixtures.push({ x: px, z, r: 0.063 });
      b.cyl(col, [px, y + 0.55, z], 0.022, 2.007, 'y', satin, 7);
      b.cyl(white, [px, y + 0.136, z], 0.024, 0.189, 'y', matte, 7);
    }
    b.box(col, [x, y + 1.091, z], [1.157, 0.622, 0.024]);
    for (const s of [-1, 1]) b.box(white, [x, y + 1.091 + s * 0.239, z], [1.142, 0.022, 0.028]);
    b.box(white, [x, y + 1.091, z], [0.242, 0.081, 0.027]);
    b.box(white, [x, y + 1.091, z], [0.081, 0.242, 0.029]);
  }
  // Low split rails along the outside edge of the snowfield.
  let last: V | undefined;
  for (let i = 0; i <= 18; i++) {
    const z = 15 + i * 2.114,
      x = piste(z) + 4.936,
      h = field.at(x, z).y;
    field.fixtures.push({ x, z, r: 0.092 });
    b.cyl(0x785034, [x, h + 0.361, z], 0.071, 1.267, 'y', matte, 8);
    b.cyl(white, [x, h + 0.994, z], 0.077, 0.041, 'y', matte, 8);
    if (last)
      for (const dy of [0.394, 0.811, 0.864]) {
        b.rod(
          dy === 0.864 ? white : 0x925935,
          [x, h + dy, z],
          [last[0], last[1] + dy, last[2]],
          dy === 0.864 ? 0.036 : 0.053,
          matte,
          6,
        );
      }
    last = [x, h, z];
  }
  return b.build(scene, 'Ski run and cableway');
}
// The way of a skier down the piste, in turns that lead through the place where the owner put them
export function slalom(field: Snowfield, { x, z }: { x: number; z: number }): Travel | undefined {
  const from = 15.4,
    to = 53,
    off = x - piste(z);
  if (z < from || z > to || Math.abs(off) > 4.4) return;
  const wide = 1.55 + 0.4 * Math.abs(Math.sin(z * 7.1)),
    phase = Math.asin(Math.max(-0.95, Math.min(0.95, off / wide))) - z * 0.62;
  const path: V[] = [];
  for (let k = from; k <= to; k += 0.4) {
    const u = piste(k) + wide * Math.sin(k * 0.62 + phase);
    path.push([u, field.at(u, k).y, k]);
  }
  const way = travel({ path, ends: 'again', speed: 3.1, wait: 1.5, tilt: true, lean: 0.8 });
  // Everyone needs the same time, so that nobody runs into somebody else.
  way.speed = way.length / 14;
  way.start = (z - from) / (to - from);
  return way;
}
