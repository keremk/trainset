import type * as T from 'three';
import { Batch, halo, numberPlate, PI, warm } from '../render/kit.ts';
import {
  black,
  blued,
  brass,
  bright,
  casting,
  iron,
  nickel,
  oxblood,
  paint,
  red,
  sides,
  steel,
} from './finishes.ts';
import { buffers, rivets } from './parts.ts';

export function footplate(b: Batch, length: number, root: T.Group) {
  const end = length / 2 - 0.48;
  buffers(b, end, 1.083, red);
  b.round(oxblood, [0, 1.123, 0], [length - 1.026, 0.536, 1.256], 0.03, casting);
  b.round(iron, [0, 1.468, 0], [length - 0.74, 0.118, 2.973], 0.021, blued);
  b.round(0x413b30, [0, 1.528, 0], [length - 0.787, 0.036, 2.851], 0.007, casting);
  for (const s of sides) {
    b.box(red, [0, 1.313, 1.39 * s], [length - 0.91, 0.199, 0.104], paint);
    b.box(steel, [0, 1.509, 1.485 * s], [length - 0.874, 0.027, 0.025], bright);
    b.box(oxblood, [0, 1.224, 1.418 * s], [length - 0.93, 0.036, 0.103], casting);
    for (const x of [-0.79, -0.415, 0, 0.415, 0.79]) {
      b.box(red, [x * end, 1.32, s * 1.445], [0.114, 0.186, 0.018], paint);
      rivets(b, [x * end, 1.273, s * 1.457], [0, 0.087, 0], 2, 'z', s, steel, 0.017);
    }
    const n = Math.floor((length - 1) / 0.168);
    rivets(
      b,
      [-(length - 1.275) / 2, 1.313, 1.447 * s],
      [(length - 1.275) / (n - 1), 0, 0],
      n,
      'z',
      s,
      oxblood,
      0.021,
    );
    for (const f of sides) {
      const x = (end - 0.183) * f,
        z = 1.069 * s;
      b.round(black, [x, 1.68, z], [0.147, 0.319, 0.195], 0.014, blued);
      b.box(iron, [x, 1.556, z], [0.261, 0.032, 0.285], casting);
      b.cyl(iron, [x, 1.977, z], 0.189, 0.23, 'x', casting, 28);
      b.cyl(brass, [x + 0.106 * f, 1.977, z], 0.193, 0.036, 'x', bright, 28);
      b.cyl(
        f > 0 ? 0xffffff : 0xad2c19,
        [x + 0.125 * f, 1.977, z],
        0.144,
        0.017,
        'x',
        f > 0 ? warm : paint,
        28,
      );
      b.ring(nickel, [x + 0.134 * f, 1.977, z], 0.145, 0.009, 'x', bright, 28);
      if (f > 0) halo(root, [x + 0.157, 1.977, z], 0.868);
      b.cyl(iron, [x, 2.172, z], 0.064, 0.081, 'y', blued);
      b.ring(iron, [x, 2.256, z], 0.051, 0.012, 'x', blued, 14);
    }
  }
}

export function boardingSteps(b: Batch, x: number, s: number) {
  for (const f of sides) {
    b.box(iron, [x + 0.384 * f, 0.827, s * 1.36], [0.043, 1.193, 0.288], blued);
    for (const h of [0.367, 0.676, 0.993])
      b.cyl(steel, [x + 0.383 * f, h, 1.509 * s], 0.026, 0.034, 'z', bright, 6);
    b.pipe(
      nickel,
      [
        [x + 0.411 * f, 1.54, s * 1.414],
        [x + 0.411 * f, 1.78, s * 1.488],
        [x + 0.411 * f, 2.758, s * 1.49],
        [x + 0.411 * f, 2.873, s * 1.385],
      ],
      0.022,
      bright,
    );
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.306 + i * 0.312;
    b.round(iron, [x, y, s * 1.387], [0.798, 0.046, 0.34], 0.012, casting);
    b.box(0xaca17b, [x, y + 0.018, s * 1.564], [0.78, 0.023, 0.02], bright);
    for (let k = 0; k < 8; k++)
      b.box(0x715b41, [x - 0.3 + 0.086 * k, y + 0.028, s * 1.388], [0.026, 0.016, 0.312], blued);
  }
}

export function plate(b: Batch, x: number, y: number, z: number, angle: number, text: string, w = 0.82) {
  const dx = Math.sin(angle),
    dz = Math.cos(angle);
  b.round(0xae8545, [x, y, z], [w + 0.042, 0.277, 0.034], 0.008, bright, [0, angle, 0]);
  b.plane(
    0xffffff,
    [x + 0.02 * dx, y, z + 0.02 * dz],
    w,
    0.242,
    numberPlate(text, '#f8deb4', '#161712'),
    [0, angle, 0],
  );
}

export function louvres(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  n: number,
  s: number,
  body: number,
) {
  b.round(iron, [x, y, z], [w + 0.053, h + 0.053, 0.049], 0.012, blued);
  b.box(black, [x, y, z + 0.026 * s], [w, h, 0.019], casting);
  for (let k = 1; k <= n; k++) {
    const v = y + h * (k / (n + 1) - 0.5);
    b.round(body, [x, v, z + 0.048 * s], [w - 0.039, 0.031, 0.087], 0.008, paint, [s * 0.39, 0, 0]);
  }
}

export function axleBox(b: Batch, x: number, r: number, s: number) {
  const z = 1.06 * s;
  for (let j = 0; j < 4; j++)
    b.round(0x474137, [x, r + 0.393 - j * 0.046, z], [1.658 - j * 0.266, 0.038, 0.09], 0.011, blued);
  for (const f of sides) {
    b.box(iron, [x + 0.253 * f, r + 0.134, z], [0.073, 0.701, 0.164], casting);
    b.box(iron, [x + 0.773 * f, r + 0.406, z], [0.116, 0.262, 0.191], blued);
    b.cyl(steel, [x + 0.773 * f, r + 0.338, z + 0.112 * s], 0.039, 0.056, 'z', bright, 6);
    b.cyl(steel, [x + 0.251 * f, r - 0.124, z + 0.119 * s], 0.028, 0.051, 'z', bright, 6);
  }
  b.round(iron, [x, r, z], [0.402, 0.396, 0.207], 0.039, casting);
  b.cyl(0x57524d, [x, r, z + 0.119 * s], 0.161, 0.067, 'z', blued, 22);
  b.cyl(iron, [x, r, z + 0.159 * s], 0.116, 0.019, 'z', casting, 22);
  for (let j = 0; j < 6; j++) {
    const a = (PI * j) / 3;
    b.cyl(
      nickel,
      [x + 0.134 * Math.cos(a), r + 0.134 * Math.sin(a), z + 0.162 * s],
      0.018,
      0.034,
      'z',
      bright,
      6,
    );
  }
}
