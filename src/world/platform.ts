import * as T from 'three';
import {
  Batch,
  PI,
  blackIron,
  enamel,
  halo,
  lettering,
  matte,
  metal,
  random,
  satin,
  shadow,
  warm,
} from '../render/kit.ts';
import { logs } from '../vehicles/wagons.ts';
import { height } from './fields.ts';
import { track, offset, length, railTop } from '../railway/line.ts';

const iron = 0x242a28,
  bronze = 0x906532,
  timber = 0x855634,
  ivory = 0xe6d6ad,
  red = 0xb1241b;
const platform = 1.026;
export const lampPositions = [-14.632, -4.73, 0.715, 13.436, 20.07];

function lantern(b: Batch, scene: T.Scene, x: number, y: number, z: number) {
  b.cyl(iron, [x, y + 0.357, z], 0.141, 0.713, 'y', blackIron, 14, 0.079);
  b.cyl(iron, [x, y + 2.005, z], 0.066, 3.407, 'y', blackIron, 10);
  b.cyl(iron, [x, y + 3.664, z], 0.089, 0.134, 'y', blackIron, 10);
  for (const yy of [0.17, 0.62, 3.56])
    b.cyl(bronze, [x, y + yy, z], yy < 0.2 ? 0.152 : 0.108, 0.063, 'y', metal);
  b.pipe(
    iron,
    [
      [x, y + 3.63, z],
      [x, y + 3.968, z + 0.222],
      [x, y + 4.105, z + 0.653],
      [x, y + 3.987, z + 1.013],
      [x, y + 3.719, z + 1.192],
    ],
    0.046,
    blackIron,
  );
  b.cyl(iron, [x, y + 3.74, z + 1.193], 0.113, 0.159, 'y', blackIron);
  b.cyl(iron, [x, y + 3.593, z + 1.193], 0.389, 0.185, 'y', blackIron, 22, 0.114);
  b.cyl(ivory, [x, y + 3.494, z + 1.193], 0.366, 0.031, 'y', satin, 22);
  b.ball(0xffffff, [x, y + 3.443, z + 1.193], [0.131, 0.18, 0.131], warm);
  halo(scene, [x, y + 3.419, z + 1.193], 2.42);
  b.plane(0x000000, [x, y + 0.008, z], 0.85, 0.85, shadow, [-PI / 2, 0, 0]);
}
function bench(b: Batch, x: number, z: number) {
  for (const s of [-1, 1]) {
    for (const f of [-1, 1])
      b.box(iron, [x + s * 0.886, platform + 0.246, z + f * 0.184], [0.064, 0.492, 0.1], blackIron);
    b.box(
      iron,
      [x + s * 0.9, platform + 0.695, z - 0.244],
      [0.073, 0.668, 0.086],
      blackIron,
      [0.12, 0, 0],
    );
    b.box(iron, [x + s * 0.9, platform + 0.43, z], [0.091, 0.084, 0.625], blackIron);
  }
  for (let i = 0; i < 4; i++) {
    b.box(timber, [x, platform + 0.484, z + i * 0.158 - 0.22], [2.312, 0.067, 0.145]);
    if (i < 3)
      b.box(timber, [x, platform + 0.682 + i * 0.132, z - 0.202 - i * 0.014], [2.312, 0.119, 0.052]);
  }
  b.plane(0x000000, [x, platform + 0.01, z], 3.7, 1.43, shadow, [-PI / 2, 0, 0]);
}

function luggage(b: Batch, x: number, y: number, z: number, tone: number) {
  b.round(tone, [x, y + 0.184, z], [0.556, 0.369, 0.239], 0.034, satin);
  for (const s of [-1, 1]) b.box(0x3f261b, [x + s * 0.181, y + 0.187, z], [0.036, 0.374, 0.249]);
  b.box(0xc49346, [x, y + 0.319, z + 0.124], [0.073, 0.06, 0.021], metal);
  b.box(0x41291f, [x, y + 0.39, z], [0.196, 0.059, 0.054]);
}

function person(
  scene: T.Scene,
  x: number,
  z: number,
  yaw: number,
  shirt: number,
  pants: number,
  style: number,
  y = platform,
) {
  const b = new Batch(),
    coat = style % 3 === 2,
    heightScale = 1 + (style - 2) * 0.025;
  const skin = style === 4 ? 0xb87953 : 0xe6ae83;
  b.plane(0x000000, [0, 0.012, 0], 0.861, 0.676, shadow, [-PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    const f = s * (style % 2 ? 0.128 : 0.049);
    b.rod(pants, [s * 0.1, 0.9, 0], [s * 0.121, 0.489, f * 0.443], 0.103, satin);
    b.rod(pants, [s * 0.121, 0.489, f * 0.443], [s * 0.138, 0.091, f], 0.087, satin);
    b.ball(0x35231d, [s * 0.138, 0.075, f + 0.052], [0.089, 0.076, 0.156], satin);
    b.round(0x241d19, [s * 0.138, 0.027, f + 0.055], [0.166, 0.047, 0.293], 0.017, blackIron);
    b.ball(pants, [s * 0.12, 0.481, f * 0.446], [0.091, 0.089, 0.092], satin);
    b.cyl(pants, [s * 0.132, 0.177, f * 0.764], 0.097, 0.098, 'y', satin, 12, 0.082);
    const handZ = s === 1 && style === 0 ? 0.31 : 0.137;
    const handY = s === 1 && style === 0 ? 1.41 : 0.897;
    b.rod(shirt, [s * 0.177, 1.323, 0], [s * 0.274, 1.058, 0.064], 0.086, satin);
    const handDirection = handY > 1.058 ? 1 : -1;
    b.rod(
      shirt,
      [s * 0.274, 1.058, 0.064],
      [s * 0.274, handY - 0.052 * handDirection, handZ - 0.027],
      0.067,
      satin,
    );
    b.ball(shirt, [s * 0.274, 1.058, 0.064], [0.081, 0.089, 0.08], satin);
    b.ball(shirt, [s * 0.18, 1.304, 0], [0.088, 0.094, 0.084], satin);
    if (style === 0 || style === 3) {
      b.rod(
        0xbba36b,
        [s * 0.274, handY - 0.085 * handDirection, handZ - 0.046],
        [s * 0.274, handY - 0.101 * handDirection, handZ - 0.054],
        0.069,
        metal,
      );
      b.box(0x172b3b, [s * 0.121, 1.188, 0.141], [0.119, 0.095, 0.049], satin);
      b.box(0x374555, [s * 0.121, 1.221, 0.173], [0.123, 0.023, 0.023], satin);
      b.rod(0x101e27, [s * 0.146, 1.37, 0.12], [s * 0.02, 1.215, 0.178], 0.032, satin);
    }
    b.ball(skin, [s * 0.274, handY, handZ], [0.057, 0.071, 0.055]);
  }
  if (coat) b.cyl(shirt, [0, 0.834, 0], 0.289, 0.496, 'y', satin, 12, 0.172);
  b.ball(shirt, [0, 1.107, 0], [0.243, 0.353, 0.172], satin);
  b.cyl(shirt, [0, 1.117, 0], 0.176, 0.427, 'y', satin, 12, 0.194);
  b.cyl(0x58402b, [0, 0.949, 0], 0.202, 0.059, 'y', satin, 12);
  b.cyl(skin, [0, 1.447, 0], 0.071, 0.16);
  b.ball(skin, [0, 1.577, 0.021], [0.129, 0.158, 0.136]);
  b.ball(skin, [0, 1.56, 0.151], [0.024, 0.033, 0.026]);
  for (const s of [-1, 1]) {
    b.ball(skin, [s * 0.12, 1.567, 0.007], [0.029, 0.043, 0.031]);
    b.ball(0x523e32, [s * 0.055, 1.588, 0.149], [0.014, 0.011, 0.009]);
    b.box(0x674428, [s * 0.058, 1.622, 0.137], [0.052, 0.008, 0.017], satin);
  }
  b.ball(0x8e5039, [0, 1.511, 0.14], [0.04, 0.008, 0.007]);
  if (style === 0 || style === 3) {
    b.cyl(0x493121, [0, 1.531, 0.155], 0.018, 0.113, 'x', satin, 8);
    b.box(0xefe9cf, [0, 1.322, 0.151], [0.061, 0.103, 0.038]);
    b.box(0x181d22, [0, 1.315, 0.175], [0.028, 0.138, 0.028]);
    b.cyl(shirt, [0, 1.014, 0], 0.218, 0.272, 'y', satin, 16, 0.195);
    b.box(0x69543a, [0, 1.042, 0.206], [0.072, 0.075, 0.024], metal);
  }
  b.ball(style === 2 ? 0xa35d24 : 0x432d24, [0, 1.644, -0.009], [0.143, 0.127, 0.144]);
  b.cyl(0xeee7c6, [0, 1.392, 0], 0.113, 0.065);
  if (style === 0 || style === 3) {
    b.cyl(iron, [0, 1.689, 0], 0.143, 0.064, 'y', blackIron, 18);
    b.ball(0x1e1a18, [0, 1.669, 0.123], [0.153, 0.023, 0.124], blackIron);
    b.cyl(style === 0 ? red : shirt, [0, 1.744, 0], 0.145, 0.092, 'y', satin, 14, 0.171);
    b.cyl(bronze, [0, 1.717, 0.159], 0.03, 0.026, 'z', metal);
    b.cyl(0xb49b58, [0, 1.711, 0], 0.149, 0.013, 'y', metal, 20);
    for (let i = 0; i < 4; i++)
      b.ball(0xdaad4f, [0, 1.09 + i * 0.067, 0.193], [0.013, 0.013, 0.012], metal);
  } else if (style === 2 || style === 4) {
    b.cyl(0xd0a664, [0, 1.687, 0], 0.231, 0.043, 'y', satin, 16);
    b.cyl(0xb79254, [0, 1.747, 0], 0.143, 0.119, 'y', satin, 16, 0.129);
  }
  if (style === 1 || style === 4) luggage(b, -0.311, 0.474, 0.155, 0x793f26);
  const a = b.build(scene, 'Painted figure');
  a.position.set(x, y, z);
  a.rotation.y = yaw;
  a.scale.setScalar(heightScale);
}

function crates(b: Batch, x: number, y: number, z: number, n: number) {
  const rng = random(n * 503);
  for (let i = 0; i < n; i++) {
    const cx = x + (i % 3) * 1.17,
      cy = y + 0.38 + 0.767 * Math.floor(i / 3),
      cz = z + rng() * 0.16;
    b.box(timber, [cx, cy, cz], [1.045, 0.745, 0.886]);
    for (const s of [-1, 1]) {
      b.box(0xa77547, [cx + s * 0.437, cy, cz], [0.103, 0.76, 0.949]);
      b.box(0xcc9356, [cx, cy + s * 0.297, cz], [1.063, 0.079, 0.935]);
      b.box(0xbe844c, [cx, cy, cz + s * 0.456], [1.098, 0.089, 0.053], matte, [0, 0, 0.52]);
    }
  }
}

function semaphore(b: Batch, x: number, z: number, turn: number, scene: T.Scene) {
  const y = height(x, z);
  b.box(0x746e61, [x, y + 0.215, z], [0.735, 0.56, 0.68]);
  b.cyl(iron, [x, y + 3.039, z], 0.102, 5.808, 'y', blackIron, 10);
  for (let i = 0; i < 9; i++)
    b.box(i % 2 ? ivory : red, [x, y + 0.674 + i * 0.552, z + 0.119], [0.143, 0.551, 0.039], satin);
  b.cyl(iron, [x, y + 5.734, z], 0.313, 0.455, 'z', blackIron, 24);
  b.ball(0x303024, [x, y + 6.006, z], [0.169, 0.197, 0.167]);
  b.cyl(0x398f54, [x, y + 5.734, z + 0.24], 0.189, 0.07, 'z', enamel);
  b.cyl(0x75ee6d, [x, y + 5.734, z + 0.276], 0.081, 0.018, 'z', satin);
  for (const f of [-1, 1]) {
    b.box(iron, [x + 0.331, y + 2.695, z + f * 0.121], [0.037, 4.64, 0.038], blackIron);
  }
  for (let i = 0; i < 14; i++)
    b.box(iron, [x + 0.331, y + 0.51 + i * 0.337, z], [0.04, 0.034, 0.25], blackIron);
  const arm = new Batch();
  arm.round(red, [1.014, 0, 0], [2.286, 0.331, 0.13], 0.05, satin);
  arm.box(ivory, [1.041, 0, 0], [1.758, 0.123, 0.151]);
  arm.cyl(red, [2.1, 0, 0], 0.238, 0.154, 'z', satin, 20);
  arm.cyl(ivory, [2.1, 0, 0], 0.134, 0.164, 'z', satin, 20);
  const o = arm.build(scene, 'Semaphore arm');
  o.position.set(x, y + 5.742, z - 0.32);
  o.rotation.z = turn;
}

export function platformProps(scene: T.Scene) {
  const b = new Batch();
  const freight = new T.Group();
  scene.add(freight);
  freight.position.set(17, railTop, -27.2);
  logs(freight);
  crates(b, 7, 1.187, -23, 5);
  crates(b, 19, 1.187, -23, 4);
  crates(b, -12.1, platform, 23.591, 4);
  for (const x of lampPositions) lantern(b, scene, x, platform, 27.176);
  for (const x of [-7.88, 1.183, 10.049, 16.895]) bench(b, x, 25.25);
  for (const x of [-13.48, 17.509]) {
    for (const s of [-1, 1])
      b.cyl(iron, [x + s * 1.548, platform + 1.438, 28.314], 0.059, 2.911, 'y', blackIron, 8);
    b.box(iron, [x, platform + 2.611, 28.314], [3.971, 0.774, 0.125], satin);
    for (const s of [-1, 1])
      b.plane(
        0xffffff,
        [x, platform + 2.61, 28.39 - (s < 0 ? 0.153 : 0)],
        3.884,
        0.727,
        lettering('FALKENRIED', '#fff9da', '#193931'),
        [0, s < 0 ? PI : 0, 0],
      );
  }
  luggage(b, 2.421, platform, 25.578, 0x793924);
  luggage(b, 3.041, platform, 25.602, 0x624a1f);
  luggage(b, 2.646, platform + 0.394, 25.58, 0x825c40);
  // Fences on both sides of the station yard.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const x = 6 + side * (2.84 + i * 0.547);
      b.box(timber, [x, 1.522, 16.503], [0.215, 1.021, 0.116]);
      b.cyl(0x96623e, [x, 2.083, 16.503], 0.121, 0.16, 'y', matte, 4, 0.013);
    }
    for (const y of [1.32, 1.818]) b.box(0x67452f, [6 + side * 8.637, y, 16.56], [11.838, 0.118, 0.074]);
  }
  semaphore(b, -19.37, 29.626, 0.565, scene);
  semaphore(b, 39, -29.4, -0.062, scene);
  // Kilometer posts and a line of porcelain insulators.
  for (let i = 0; i < 32; i++) {
    const p = track((length * i) / 32),
      { x, z } = offset(p, -2.841),
      y = height(x, z);
    if (y < -0.3 || i % 2 === 0) continue;
    b.round(0xb8ab87, [x, y + 0.371, z], [0.179, 0.847, 0.201], 0.018);
    b.box(iron, [x, y + 0.636, z], [0.189, 0.108, 0.216]);
    b.box(0x786a52, [x, y + 0.042, z], [0.289, 0.112, 0.311]);
    const angle = Math.atan2(p.dz, -p.dx);
    b.plane(
      0xffffff,
      [x + p.dz * 0.123, y + 0.478, z - p.dx * 0.123],
      0.15,
      0.151,
      lettering(String(i), '#373427'),
      [0, angle, 0],
    );
  }
  // Grass and lichen taking root at the base of the platform wall.
  const sprout = random(438);
  for (let k = 0; k < 625; k++) {
    const x = -17.69 + sprout() * 39.274,
      z = 30.707 + sprout() * 0.529;
    const h = 0.053 + sprout() ** 2 * 0.267;
    const clump = new T.Color(0x5c6627).multiplyScalar(0.571 + sprout() * 0.729);
    b.stone(clump, [x, 0.072, z], [h * 0.76, h, h * 0.73], matte, [sprout(), sprout(), sprout()]);
    b.stone(0x827239, [x + 0.125, 0.054, z + 0.021], [h * 0.777, h * 0.752, h * 0.556]);
    for (let i = 0; i < 3; i++)
      b.rod(
        0x857643,
        [x, 0.019, z],
        [x + (sprout() - 0.5) * 0.216, h * 1.41, z + sprout() * 0.216],
        0.009,
        matte,
        3,
      );
  }
  for (let i = 0; i < 19; i++) {
    const p = track(90 + i * 13),
      { x, z } = offset(p, 4.3);
    if ((p.z < -24 && x > -40 && x < 36) || height(x, z) < -0.2) continue;
    const y = height(x, z);
    b.cyl(0x633f25, [x, y + 3.546, z], 0.122, 7.2, 'y', matte, 9, 0.087);
    const yaw = -Math.atan2(p.dz, p.dx);
    for (const yy of [6.069, 6.771]) {
      b.box(0x614024, [x, y + yy, z], [0.139, 0.148, 1.981], matte, [0, yaw, 0]);
      for (const f of [-0.868, -0.512, 0.512, 0.868])
        b.cyl(0xbec5ba, [x - p.dz * f, y + yy + 0.161, z + p.dx * f], 0.079, 0.211, 'y', enamel, 8);
    }
  }
  b.build(scene, 'Platform furniture');
  person(scene, 2.77, 29.051, 0.613, 0x233d57, 0x1d2c3b, 0);
  person(scene, 14.33, 27.296, -0.743, 0xb06831, 0x39362b, 1);
  person(scene, 13.512, 27.764, 2.09, 0xb4321d, 0x6a2f1e, 2);
  person(scene, -1.558, 28.878, 0.42, 0x426058, 0x30373f, 4);
  person(scene, -8.066, 26.511, -0.43, 0x29466a, 0x262933, 3);
  person(scene, 18.336, 28.931, -0.9, 0xc3aa73, 0x534539, 1);
  person(scene, 19.614, -23.829, -2.548, 0x424e60, 0x472d23, 3, 1.192);
}
