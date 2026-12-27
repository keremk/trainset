import * as T from 'three';
import { chalet, alpineStation } from '../alps/chalet.ts';
import { skiGuest } from '../alps/passenger.ts';
import { skier } from '../alps/skier.ts';
import { catalog } from '../railway/catalog.ts';
import {
  Batch,
  PI,
  TAU,
  random,
  satin,
  blackIron,
  matte,
  metal,
  lettering,
  signs, type V,
} from '../render/kit.ts';
import { upright, sillWood } from './joinery.ts';
import { cyclist, rider } from './figures.ts';
import { sheep } from './sheep.ts';
import { build, pots, roof, brick, limestone, pane, facade } from './buildings.ts';

// Oriented details use local +Z as the entrance. Only the complete model turns on the table.
const oak = 0x845431,
  beam = 0x493120,
  cream = 0xf5dfb2,
  ivory = 0xffefcf,
  iron = 0x35312b;
const sides = [-1, 1];
function flowerTub(b: Batch, x: number, z: number, r: number, seed: number) {
  const rn = random(seed);
  b.cyl(0xa34b2c, [x, r * 0.52, z], r * 0.66, r, 'y', matte, 10, r);
  b.cyl(0xbd6337, [x, r * 0.93, z], r * 1.065, r * 0.24, 'y', matte, 10);
  b.cyl(0x362619, [x, r * 1.065, z], r * 0.97, 0.04);
  for (let i = 0; i < 32; i++) {
    const a = rn() * TAU,
      d = rn() ** 0.6 * r * 1.14,
      dx = x + d * Math.sin(a),
      dz = z + d * Math.cos(a);
    const y = r * (1.34 + rn() * 0.72) - d * 0.4;
    b.stone(rn() > 0.54 ? 0x43591f : 0x769138, [dx, y, dz], [r * 0.45, r * 0.55, r * 0.44]);
    if (i % 3 === 0)
      b.stone(i % 2 ? 0xa7181d : 0xf7a02b, [dx, y + r * 0.45, dz], [r * 0.25, r * 0.24, r * 0.26]);
  }
}
function corners(b: Batch, w: number, d: number, count: number) {
  const rn = random(438);
  for (const x of sides)
    for (const z of sides)
      for (let i = 0; i < count; ++i) {
        const tint = new T.Color(0xcfb695).multiplyScalar(0.82 + rn() * 0.37);
        b.box(
          tint,
          [x * (w / 2 - 0.049), 0.215 + i * 0.418, z * (d / 2 - 0.049)],
          [i % 2 ? 0.48 : 0.68, 0.396, i % 2 ? 0.68 : 0.48],
          limestone,
        );
      }
}
function cottage() {
  const w = 7.95,
    d = 5.7;
  const b = build(w, d, 2, catalog.cottage.color, 0x9f4928, 0x485437);
  corners(b, w, d, 16);
  // Lean-to canopy, cast iron brackets and a lantern over the threshold.
  b.box(beam, [0, 3.019, 3.49], [2.86, 0.147, 1.47], matte, [0.29, 0, 0]);
  for (let i = -8; i <= 8; i++)
    b.box(
      i % 2 ? 0x8c512e : 0x74422d,
      [i * 0.164, 3.094, 3.509],
      [0.152, 0.078, 1.5],
      matte,
      [0.29, 0, 0],
    );
  b.cyl(0x533d33, [0, 2.85, 4.234], 0.069, 2.912, 'x', blackIron);
  for (const s of sides) {
    b.rod(beam, [s * 1.09, 2.21, 2.94], [s * 1.09, 2.84, 3.963], 0.073);
    b.box(oak, [s * 1.09, 2.602, 2.933], [0.131, 1.072, 0.186]);
    flowerTub(b, s * 2.628, 3.36, 0.414, 1309 + s);
    flowerTub(b, s * 3.432, 3.18, 0.265, 2407 + s);
  }
  b.cyl(0x554331, [0, 2.868, 3.636], 0.043, 0.226);
  b.cyl(0x4b4336, [0, 2.752, 3.636], 0.19, 0.117, 'y', blackIron, 12, 0.084);
  b.ball(0xffdb91, [0, 2.686, 3.636], [0.11, 0.138, 0.111], satin);
  const g = b.build(new T.Group(), 'Garden cottage');
  g.userData.vents = pots(w, d, 7.09);
  return g;
}
function barrel(b: Batch, x: number, y: number, z: number) {
  b.cyl(0x905637, [x, y + 0.211, z], 0.287, 0.422, 'y', matte, 16, 0.35);
  b.cyl(0x92613c, [x, y + 0.633, z], 0.35, 0.422, 'y', matte, 16, 0.287);
  for (const h of [0.063, 0.291, 0.556, 0.782])
    b.cyl(iron, [x, y + h, z], h < 0.1 || h > 0.71 ? 0.318 : 0.358, 0.058, 'y', blackIron);
}
function goodsShed() {
  const b = new Batch(),
    rn = random(2201);
  const wood = catalog.shed.color;
  b.box(0x826950, [0, 0.324, 0], [11.051, 0.723, 7.502], brick);
  for (let i = 0; i < 23; i++)
    b.box(i % 2 ? oak : 0x916343, [0, 0.768, -3.583 + i * 0.325], [11.113, 0.167, 0.316], sillWood);
  b.box(0x302318, [0, 2.891, -2.636], [10.49, 4.103, 0.294]);
  for (const s of sides) {
    for (let i = 0; i < 44; i++) {
      const x = -5.143 + i * 0.239;
      if (s > 0 && Math.abs(x + 0.64) < 1.785) continue;
      b.box(i % 3 ? wood : 0x956443, [x, 2.945, s * 2.493], [0.231, 4.19, 0.173], upright);
    }
    for (let i = 0; i < 22; i++)
      b.box(i % 3 ? wood : 0x71412d, [s * 5.2, 2.945, -2.4 + i * 0.23], [0.17, 4.19, 0.22], upright);
    for (let i = 0; i < 5; i++) {
      const x = -5.136 + i * 2.566;
      b.box(beam, [x, 2.87, s * 2.605], [0.162, 4.021, 0.194]);
      b.rod(beam, [x, 3.946, s * 2.647], [x, 4.514, s * 3.233], 0.079);
    }
    for (const h of [0.964, 3.861, 4.661]) {
      b.box(beam, [0, h, s * 2.627], [10.583, 0.18, 0.223]);
      b.box(beam, [5.262 * s, h, 0], [0.221, 0.18, 5.322]);
    }
    b.box(beam, [s * 5.332, 2.823, 0], [0.092, 1.43, 2.48]);
    b.box(0xffffff, [s * 5.398, 2.823, 0], [0.083, 1.265, 2.27], pane);
    for (let i = -2; i <= 2; i++) b.box(cream, [s * 5.435, 2.823, 0.383 * i], [0.055, 1.283, 0.052]);
    b.box(cream, [s * 5.442, 2.823, 0], [0.055, 0.079, 2.271]);
  }
  b.box(0x302617, [0, 4.853, 0], [10.39, 0.163, 4.974]);
  b.box(wood, [-0.636, 4.427, 2.516], [3.678, 1.066, 0.208]);
  b.box(iron, [0, 3.893, 2.889], [9.985, 0.107, 0.116], blackIron);
  b.box(beam, [-0.623, 3.966, 3.343], [2.857, 0.59, 0.19], sillWood);
  for (const x of [-1.76, 0.506]) b.rod(iron, [x, 4.32, 3.318], [x, 4.149, 3.318], 0.028, blackIron);
  b.plane(0xffffff, [-0.623, 3.966, 3.447], 2.723, 0.49, lettering('GÜTERHALLE', '#f8eaca', '#35473a'));
  for (const s of sides) {
    const x = -0.573 + s * 2.504;
    for (let i = -5; i <= 5; i++)
      b.box(i % 2 ? 0x69402c : wood, [x + i * 0.177, 2.294, 2.868], [0.171, 2.811, 0.121], upright);
    for (const q of sides) {
      b.box(oak, [x + q * 0.896, 2.293, 2.955], [0.137, 2.823, 0.099]);
      b.box(oak, [x, 2.293 + q * 1.261, 2.975], [1.87, 0.144, 0.08]);
      b.box(iron, [x + q * 0.635, 3.745, 2.982], [0.114, 0.466, 0.084], blackIron);
    }
    b.box(0x9f7047, [x, 2.31, 2.955], [0.126, 2.913, 0.096], matte, [0, 0, s * 0.609]);
    b.cyl(iron, [x - s * 0.764, 2.074, 3.062], 0.046, 0.324, 'y', metal);
  }
  for (let i = 0; i < 12; i++) {
    const x = i < 5 ? 2.708 + (i % 3) * 0.903 : -1.049 + (i % 3) * 0.91;
    const z = i < 5 ? 3.291 : 0.803;
    const y = 1.288 + (i < 5 ? Math.floor(i / 3) : Math.floor((i - 5) / 3)) * 0.82;
    b.box(rn() > 0.5 ? 0xb78a58 : 0xb47742, [x, y, z], [0.842, 0.788, 0.752], sillWood);
    for (const s of sides)
      b.box(0x986135, [x, y + s * 0.331, z + 0.382], [0.821, 0.077, 0.037], sillWood);
    if (i % 3 === 0) b.box(0xe4caa2, [x - 0.113, y + 0.13, z + 0.387], [0.201, 0.13, 0.021]);
    for (const s of sides) b.box(0x764a2c, [x + s * 0.312, y, z + 0.383], [0.069, 0.787, 0.042]);
  }
  barrel(b, -4.513, 0.85, 3.316);
  barrel(b, -0.83, 0.85, 2.416);
  roof(b, 10.5, 5.15, 5, 0x71604c);
  return b.build(new T.Group(), 'Goods shed');
}
// Slatted tank with hoops, a boarded hatch, a metal delivery pipe and a ladder.
function waterTower() {
  const b = new Batch(),
    wood = catalog.tower.color;
  b.cyl(0xa18562, [0, 0.28, 0], 2.451, 0.59, 'y', brick, 8, 2.38);
  b.cyl(0xb7926c, [0, 2.476, 0], 2.264, 4.496, 'y', brick, 8, 1.975);
  for (const [y, r, h] of [
    [0.671, 2.294, 0.18],
    [4.43, 2.19, 0.218],
    [4.699, 2.364, 0.196],
    [4.94, 2.7, 0.27],
  ])
    b.cyl(0x9d8d71, [0, y, 0], r, h, 'y', limestone, 8);
  b.box(beam, [0, 1.37, 2.071], [1.32, 2.758, 0.497]);
  for (let i = -3; i <= 3; i++)
    b.box(i % 2 ? 0x704128 : 0x5c3723, [i * 0.153, 1.293, 2.343], [0.146, 2.517, 0.092], upright);
  b.box(0xc5ac86, [0, 2.714, 2.233], [1.577, 0.242, 0.416], limestone);
  b.ball(0xc29746, [0.347, 1.167, 2.414], [0.065, 0.064, 0.06], metal);
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8,
      dx = Math.sin(a),
      dz = Math.cos(a);
    b.rod(beam, [dx * 1.944, 3.737, dz * 1.944], [dx * 2.489, 4.848, dz * 2.489], 0.107);
    if (i > 0 && i % 2 === 0) {
      b.box(0x382921, [dx * 2.05, 2.776, dz * 2.05], [0.804, 1.477, 0.346], matte, [0, a, 0]);
      b.box(0xffffff, [dx * 2.247, 2.776, dz * 2.247], [0.662, 1.223, 0.079], pane, [0, a, 0]);
      b.box(cream, [dx * 2.298, 2.776, dz * 2.298], [0.047, 1.29, 0.061], matte, [0, a, 0]);
      b.box(cream, [dx * 2.298, 2.834, dz * 2.298], [0.668, 0.049, 0.052], matte, [0, a, 0]);
    }
  }
  b.cyl(0x392820, [0, 6.927, 0], 2.351, 3.738, 'y', matte, 56);
  for (let i = 0; i < 56; i++) {
    const a = (TAU * i) / 56;
    b.box(
      i % 5 === 0 ? 0x78442c : i % 3 === 0 ? 0x995835 : wood,
      [Math.sin(a) * 2.378, 6.927, Math.cos(a) * 2.378],
      [0.256, 3.749, 0.099],
      upright,
      [0, a, 0],
    );
    if (i % 4 === 0) {
      b.box(beam, [Math.sin(a) * 2.472, 6.936, Math.cos(a) * 2.472], [0.152, 3.732, 0.145], matte, [
        0,
        a,
        0,
      ]);
      b.rod(
        0x635042,
        [Math.sin(a) * 2.765, 8.872, Math.cos(a) * 2.765],
        [0, 10.664, 0],
        0.035,
        blackIron,
      );
    }
  }
  for (const y of [5.26, 5.63, 6.672, 7.833, 8.612])
    b.cyl(iron, [0, y, 0], 2.493, 0.109, 'y', blackIron, 56);
  b.cyl(0x543d32, [0, 8.795, 0], 2.825, 0.231, 'y', matte, 32);
  b.cyl(0x736357, [0, 9.755, 0], 2.849, 1.835, 'y', satin, 14, 0.05);
  b.cyl(iron, [0, 10.689, 0], 0.372, 0.411, 'y', blackIron, 12);
  b.cyl(0x737260, [0, 11.02, 0], 0.523, 0.386, 'y', metal, 12, 0.04);
  b.pipe(
    0x605447,
    [
      [1.115, 5.268, 1.772],
      [1.456, 5.268, 2.261],
      [1.827, 5.179, 2.46],
      [1.863, 4.782, 2.46],
      [1.862, 0.15, 2.46],
    ],
    0.127,
    blackIron,
  );
  for (const y of [0.26, 1.59, 3.96, 4.738]) b.cyl(0x90714a, [1.862, y, 2.46], 0.187, 0.129, 'y', metal);
  b.ring(0x9c3d20, [1.855, 1.62, 2.662], 0.26, 0.043, 'z', satin, 16);
  b.cyl(iron, [1.86, 1.61, 2.612], 0.06, 0.302, 'z', metal);
  for (const s of sides) b.cyl(iron, [-2.562, 4.54, s * 0.291], 0.046, 9.207, 'y', blackIron);
  for (let j = 1; j <= 23; j++) b.cyl(iron, [-2.566, 0.385 * j, 0], 0.042, 0.586, 'z', blackIron, 8);
  return b.build(new T.Group(), 'Water tower');
}
function signalBox() {
  const b = new Batch(),
    green = catalog.signal.color;
  const x = 0.67;
  b.box(0xb39271, [x, 1.712, 0], [5.522, 3.444, 3.93], brick);
  for (const y of [0.14, 3.387]) b.box(0xb7a080, [x, y, 0], [5.966, 0.321, 4.156], limestone);
  b.box(beam, [x + 1.128, 1.282, 2.021], [1.285, 2.545, 0.142]);
  for (let i = -3; i <= 3; i++)
    b.box(green, [x + 1.128 + i * 0.146, 1.226, 2.105], [0.137, 2.37, 0.06], upright);
  b.box(0xc0ad8e, [x + 1.128, 2.542, 2.045], [1.53, 0.192, 0.235], limestone);
  for (const h of [0.68, 1.783]) b.box(beam, [x + 1.119, h, 2.152], [0.933, 0.088, 0.052], blackIron);
  b.box(0x3e3326, [x - 1.159, 1.891, 2.013], [1.733, 1.322, 0.169]);
  b.box(0xffffff, [x - 1.159, 1.91, 2.116], [1.516, 1.155, 0.052], pane);
  for (let i = -1; i <= 1; i++) b.box(cream, [x - 1.16 + i * 0.41, 1.91, 2.155], [0.058, 1.168, 0.055]);
  b.box(green, [x, 4.03, 0], [5.884, 1.122, 4.213]);
  b.box(0x463d2f, [x, 5.376, 0], [5.664, 1.924, 4.019]);
  for (const s of sides) {
    for (let i = 0; i < 26; i++)
      b.box(green, [x - 2.807 + i * 0.224, 4.128, s * 2.124], [0.213, 0.971, 0.074], upright);
    for (let i = 0; i < 18; i++)
      b.box(green, [x + s * 2.968, 4.128, -1.978 + i * 0.233], [0.088, 0.971, 0.218], upright);
    b.box(0xffffff, [x, 5.36, s * 2.064], [5.736, 1.615, 0.099], pane);
    b.box(0xffffff, [x + s * 2.855, 5.36, 0], [0.117, 1.612, 4.104], pane);
    for (let i = -6; i <= 6; i++)
      b.box(ivory, [x + i * 0.468, 5.353, s * 2.164], [i % 3 === 0 ? 0.098 : 0.045, 1.646, 0.115]);
    for (let i = -4; i <= 4; i++) b.box(ivory, [x + s * 2.952, 5.353, i * 0.501], [0.13, 1.66, 0.064]);
    for (const y of [4.57, 5.608, 6.142]) {
      b.box(ivory, [x, y, s * 2.166], [5.83, 0.068, 0.099]);
      b.box(ivory, [x + s * 2.95, y, 0], [0.104, 0.068, 4.17]);
    }
    for (const f of sides) b.box(beam, [x + s * 2.915, 4.869, f * 2.095], [0.159, 2.786, 0.157]);
  }
  for (const h of [3.598, 4.507, 6.199]) b.box(beam, [x, h, 0], [6.104, 0.14, 4.559]);
  b.plane(0xffffff, [x, 4.078, 2.207], 2.212, 0.464, lettering(signs.station, '#fff5dc', '#283c2c'));
  // An external steel stair rises along the gable to a boarded landing.
  for (let i = 0; i < 14; i++) {
    const z = 2.307 - i * 0.256,
      h = 0.192 + i * 0.261;
    b.box(oak, [-2.955, h, z], [1.204, 0.108, 0.32]);
    if (i % 3 === 0)
      for (const s of sides)
        b.rod(iron, [-2.955 + s * 0.539, h, z], [-2.955 + s * 0.539, h + 0.976, z], 0.032, blackIron);
  }
  b.box(beam, [-2.95, 3.596, -1.598], [1.443, 0.166, 1.188]);
  for (const s of sides) {
    const u = -2.955 + s * 0.539;
    for (const h of [0.083, 0.603, 1.144])
      b.rod(iron, [u, h, 2.307], [u, h + 3.517, -1.136], h < 0.2 ? 0.078 : 0.036, blackIron);
    b.rod(iron, [u, 0, -1.811], [u, 3.578, -1.811], 0.095, blackIron);
  }
  b.box(green, [-2.351, 4.851, -1.442], [0.152, 2.58, 1.173]);
  b.box(0xffffff, [-2.45, 5.409, -1.441], [0.099, 1.178, 0.943], pane);
  const group = b.build(new T.Group(), 'Signal box');
  const top = new Batch();
  roof(top, 5.913, 3.977, 6.481, 0x806344);
  top.build(group, 'Signal box roof').position.x = x;
  return group;
}
function villageInn() {
  const b = build(11.18, 6.12, 2, catalog.inn.color, 0x964625, 0x3d4836);
  corners(b, 11.18, 6.12, 16);
  // A projecting gallery with pierced balusters and a copper hanging sign.
  b.box(beam, [0, 3.719, 3.784], [10.16, 0.231, 1.569]);
  for (let i = 0; i < 42; i++) {
    const x = -4.89 + i * 0.239;
    b.box(i % 2 ? oak : 0x7d4928, [x, 4.291, 4.48], [0.173, 0.882, 0.096]);
    b.box(beam, [x, 4.323, 4.54], [0.178, 0.206, 0.051]);
    if (i % 5 === 0) b.rod(beam, [x, 2.911, 3.107], [x, 3.68, 4.419], 0.098);
  }
  for (const y of [3.938, 4.769]) b.box(0x60412b, [0, y, 4.469], [10.163, 0.114, 0.185]);
  for (const s of sides) {
    for (let i = 0; i < 13; i++) {
      const x = s * (1.585 + i * 0.314);
      const tint = i % 2 ? 0xeedda8 : 0xa74023;
      b.box(tint, [x, 2.864, 4.505], [0.315, 0.089, 2.442], matte, [0.324, 0, 0]);
      b.box(tint, [x, 2.325, 5.657], [0.315, 0.312, 0.074]);
      b.cyl(tint, [x, 2.174, 5.659], 0.154, 0.067, 'z', matte, 10);
    }
    for (const f of [1.223, 5.083]) b.cyl(beam, [s * f, 2.023, 4.173], 0.093, 3.811);
    for (const u of [2.089, 4.138]) {
      b.box(oak, [s * u, 0.891, 5.046], [1.613, 0.1, 0.737]);
      for (const f of sides) {
        b.box(beam, [s * u + f * 0.594, 0.508, 5.046], [0.121, 0.746, 0.421]);
        b.box(0x875636, [s * u, 0.55, 5.046 + f * 0.729], [1.613, 0.126, 0.332]);
        for (const v of sides)
          b.box(iron, [s * u + v * 0.614, 0.312, 5.046 + f * 0.729], [0.064, 0.342, 0.279], blackIron);
      }
    }
    flowerTub(b, s * 5.673, 5.482, 0.439, 733 + s);
    flowerTub(b, s * 1.152, 4.146, 0.279, 122 + s);
    for (const x of [1.566, 3.46]) flowerTub(b, s * x, 4.607, 0.328, 591 + s);
  }
  b.box(0x998365, [0, 0.062, 4.628], [12.225, 0.183, 3.341], limestone);
  b.box(beam, [0, 3.03, 4.272], [2.641, 0.626, 0.138]);
  b.plane(
    0xffffff,
    [0, 3.035, 4.349],
    2.518,
    0.541,
    lettering('GASTHOF', '#f8e1a1', '#662918', 'bold', true),
  );
  const g = b.build(new T.Group(), 'Village inn');
  for (const child of g.children) child.position.z = -1.52;
  g.userData.vents = pots(11.18, 6.12, 7.09, -1.52);
  return g;
}

function archWindow(
  b: Batch,
  x: number,
  z: number,
  front: boolean,
  s: number,
  w: number,
  y: number,
  dark = false,
) {
  const turn: V = [0, front ? 0 : PI / 2, 0];
  const at = (u: number, h: number, t: number): V =>
    front ? [x + u, h, z + s * t] : [x + s * t, h, z - u];
  const mat = dark ? matte : pane;
  for (const [t, r, c, m] of [
    [0.065, w + 0.189, 0xb4966f, limestone],
    [0.126, w + 0.058, beam, matte],
    [0.185, w, dark ? 0x664026 : 0xffffff, mat],
  ] as const) {
    b.cyl(c, at(0, y, t), r, 0.121, front ? 'z' : 'x', m, 24);
    b.box(c, at(0, y - 1.081, t), [2 * r, 2.181, 0.118], m, turn);
  }
  for (const sign of sides)
    for (let i = 0; i < 6; i++)
      b.box(
        0xab8865,
        at(sign * (w + 0.106), y - 0.18 - i * 0.363, 0.149),
        [0.2, 0.348, 0.188],
        limestone,
        turn,
      );
  for (let i = 0; i < 11; i++) {
    const a = (PI * (i + 0.5)) / 11;
    const pos = at((w + 0.12) * Math.cos(a), y + (w + 0.12) * Math.sin(a), 0.149);
    b.box(
      i === 5 ? 0xd7bd90 : 0xbba179,
      pos,
      [i === 5 ? 0.31 : 0.22, (w + 0.09) * 0.262, 0.194],
      limestone,
      [0, turn[1], a],
    );
  }
  if (dark) {
    for (let i = -5; i <= 5; i++) {
      const u = (i * w) / 5.6,
        h = 2.16 + Math.sqrt(w * w - u * u);
      b.box(
        i % 2 ? 0x684431 : 0x755137,
        at(u, y - 2.16 + h * 0.5, 0.251),
        [w / 5.96, h, 0.045],
        upright,
      );
    }
    for (const q of sides) {
      for (const h of [0.577, 1.674])
        b.box(iron, at(q * 0.538, h, 0.286), [0.581, 0.081, 0.051], blackIron);
      b.ring(0x9f753c, at(q * 0.159, 1.074, 0.326), 0.071, 0.025, 'z', metal, 12);
    }
  } else {
    b.box(iron, at(0, y - 0.896, 0.251), [0.053, 2.69, 0.048], blackIron, turn);
    for (const h of [-1.537, -0.831, -0.168, 0.211])
      b.box(iron, at(0, y + h, 0.258), [w * 1.93, 0.047, 0.057], blackIron, turn);
    b.box(0xdac19b, at(0, y - 2.202, 0.073), [w * 2 + 0.47, 0.174, 0.501], limestone, turn);
  }
}
function chapel() {
  const b = new Batch(),
    wall = catalog.chapel.color;
  b.box(wall, [0, 2.672, 0], [6.078, 5.346, 8.871], facade);
  b.box(0xb49873, [0, 0.223, 0], [6.354, 0.467, 9.186], brick);
  corners(b, 6.078, 8.871, 12);
  for (const s of sides) {
    for (const z of [-2.722, 0, 2.722]) archWindow(b, s * 3.039, z, false, s, 0.47, 3.348);
    archWindow(b, 1.881 * s, 4.434, true, 1, 0.387, 3.099);
  }
  archWindow(b, 0, 4.442, true, 1, 0.86, 2.315, true);
  for (let i = 0; i < 3; i++)
    b.box(
      0xbdac93,
      [0, 0.068 + i * 0.058, 5.122 - i * 0.206],
      [2.52 - i * 0.139, 0.143 + i * 0.113, 0.375],
      limestone,
    );
  b.cyl(beam, [0, 4.384, 4.531], 0.583, 0.286, 'z');
  b.cyl(0xffffff, [0, 4.384, 4.697], 0.474, 0.099, 'z', pane);
  b.ring(0xe4cba7, [0, 4.384, 4.728], 0.548, 0.073, 'z', limestone);
  for (let i = 0; i < 4; i++)
    b.box(0xb89668, [0, 4.384, 4.789], [0.937, 0.044, 0.049], matte, [0, 0, (i * PI) / 4]);
  for (const s of sides) flowerTub(b, s * 1.923, 4.886, 0.387, 952 + s);
  const x = -1.7,
    z = 1.859;
  b.box(wall, [x, 4.43, z], [2.592, 8.823, 2.692], facade);
  for (const h of [7.596, 8.783, 10.71]) b.box(0x705238, [x, h, z], [2.976, 0.228, 2.989]);
  for (const s of sides)
    for (const f of sides) {
      b.box(0x8c6441, [x + 1.079 * s, 9.811, z + 1.079 * f], [0.298, 1.897, 0.298], upright);
      for (const h of [9.02, 10.578])
        b.box(beam, [x + 1.079 * s, h, z + 1.079 * f], [0.382, 0.214, 0.382], sillWood);
      b.rod(beam, [x + 1.079 * s, 9.904, z + 1.079 * f], [x + 0.542 * s, 10.595, z + 1.079 * f], 0.056);
      b.rod(beam, [x + 1.079 * s, 9.904, z + 1.079 * f], [x + 1.079 * s, 10.595, z + 0.546 * f], 0.056);
    }
  b.cyl(0xc39558, [x, 9.789, z], 0.62, 0.987, 'y', metal, 18, 0.242);
  b.cyl(0xa98244, [x, 9.292, z], 0.683, 0.113, 'y', metal, 18);
  b.ball(0xaa8844, [x, 9.119, z], [0.116, 0.176, 0.116], metal);
  b.cyl(0x4c5d51, [x, 11.107, z], 2.079, 0.618, 'y', satin, 8, 1.15);
  b.cyl(0x49574f, [x, 13.191, z], 1.166, 3.637, 'y', satin, 8, 0.036);
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8;
    b.rod(
      0x77705e,
      [x + 1.166 * Math.sin(a), 11.412, z + 1.166 * Math.cos(a)],
      [x, 15.07, z],
      0.024,
      metal,
    );
  }
  b.ball(0xb6923a, [x, 15.006, z], [0.127, 0.127, 0.127], metal);
  b.cyl(0xc69d56, [x, 15.523, z], 0.042, 1.071, 'y', metal, 8);
  b.cyl(0xc69d56, [x, 15.703, z], 0.04, 0.629, 'x', metal, 8);
  const g = b.build(new T.Group(), 'Country chapel');
  const top = new Batch();
  roof(top, 8.912, 6.082, 5.352, 0xb4522e, false, wall);
  top.build(g, 'Nave roof').rotation.y = PI / 2;
  return g;
}

let bicycle: T.Group | undefined;
export const village = {
  chalet,
  alpineStation,
  skier,
  skiGuest,
  cottage,
  shed: goodsShed,
  signal: signalBox,
  tower: waterTower,
  inn: villageInn,
  chapel,
  cyclist: () => (bicycle ??= cyclist(new T.Group(), rider)).clone(),
  sheep: () => sheep(false),
  grazingSheep: () => sheep(true),
  lamb: () => sheep(false, 0.6),
};
