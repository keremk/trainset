import { Batch, PI, lettering } from '../render/kit.ts';
import { buffers, rivets } from './parts.ts';
import {
  brass,
  black,
  blued,
  bright,
  casting,
  iron,
  nickel,
  paint,
  red,
  sides,
  soot,
  steel,
} from './finishes.ts';

// Common two-axle underframe with a brake cylinder and suspended leaf springs.
export function underframe(b: Batch, l: number, span: number, number: string) {
  buffers(b, l / 2 - 0.48, 1.072, iron);
  b.box(iron, [0, 1.251, 0], [l - 0.919, 0.105, 2.664], casting);
  b.box(soot, [0, 0.991, 0], [l - 1.11, 0.212, 1.214], blued);
  b.cyl(iron, [0, 0.765, 0], 0.217, 1.413, 'x', casting, 28);
  b.cyl(steel, [0.827, 0.765, 0], 0.078, 0.396, 'x', bright);
  b.box(iron, [0.949, 0.765, 0], [0.151, 0.06, 1.661], blued);
  for (const s of sides) {
    b.cyl(black, [0, 0.918, s * 0.922], 0.039, l - 0.598, 'x', blued, 10);
    b.cyl(steel, [0, 0.956, s * 0.979], 0.018, l - 1.18, 'x', bright, 8);
    b.cyl(0x433e38, [s * 0.672, 0.765, 0], 0.244, 0.059, 'x', blued, 20);
    b.box(soot, [0, 1.091, s * 1.257], [l - 0.79, 0.242, 0.112], blued);
    for (const y of [0.961, 1.213])
      b.box(0x50443a, [0, y, s * 1.266], [l - 0.887, 0.035, 0.211], casting);
    b.box(0x625246, [0, 1.289, s * 1.329], [l - 0.824, 0.033, 0.043], bright);
    rivets(
      b,
      [-(l - 1.327) / 2, 1.143, s * 1.313],
      [(l - 1.327) / 49, 0, 0],
      50,
      'z',
      s,
      0x897967,
      0.018,
      bright,
    );
    for (const d of sides) {
      const x = (d * span) / 2;
      for (let j = 0; j < 4; j++) {
        const len = 0.934 - 0.127 * j,
          y = 0.787 - j * 0.038;
        for (const z of [-1.019, -0.923])
          b.pipe(
            0x3c3935,
            [
              [x - len, y + 0.124, s * z],
              [x - 0.4 * len, y + 0.036, s * z],
              [x, y, s * z],
              [x + 0.4 * len, y + 0.036, s * z],
              [x + len, y + 0.124, s * z],
            ],
            0.021,
            blued,
          );
      }
      for (const f of sides) {
        b.box(iron, [x + f * 0.899, 0.953, s * 0.985], [0.151, 0.337, 0.216], casting);
        b.cyl(0x9a8f7e, [x + f * 0.899, 0.891, s * 1.098], 0.044, 0.045, 'z', bright, 6);
        b.box(iron, [x + f * 0.528, 0.784, s * 0.979], [0.057, 0.203, 0.157], casting);
        b.box(soot, [x + f * 0.435, 0.667, s * 0.927], [0.121, 0.752, 0.078], casting, [
          0,
          0,
          -0.655 * f,
        ]);
        b.box(iron, [x + f * 0.212, 0.599, s * 0.931], [0.074, 0.796, 0.132], blued);
        b.box(0x544d42, [x + f * 0.218, 0.316, s * 0.978], [0.11, 0.083, 0.061], blued);
        b.cyl(steel, [x + f * 0.218, 0.317, s * 1.016], 0.023, 0.031, 'z', bright, 6);
        b.box(iron, [x + f * 0.515, 0.506, s * 0.725], [0.09, 0.308, 0.15], casting);
        b.rod(iron, [x + f * 0.507, 0.421, s * 0.812], [x + f * 0.642, 1, s * 0.812], 0.037, blued);
      }
      b.rod(0x4c4940, [x - d * 0.623, 0.496, s * 0.806], [d * 0.447, 0.571, s * 0.816], 0.03, blued);
      b.box(iron, [x, 0.236, s * 0.939], [0.585, 0.067, 0.117], blued);
      b.round(iron, [x, 0.49, s * 0.965], [0.388, 0.356, 0.309], 0.061, casting);
      b.cyl(0x625746, [x, 0.49, s * 1.118], 0.131, 0.075, 'z', bright, 20);
      b.round(0x393633, [x, 0.49, s * 1.155], [0.194, 0.197, 0.057], 0.019, blued);
      for (const t of sides)
        b.cyl(0x83715f, [x + t * 0.126, 0.488, s * 1.129], 0.029, 0.064, 'z', bright, 6);
      b.box(iron, [x, 0.648, s * 1.141], [0.277, 0.06, 0.058], blued);
      b.box(iron, [x, 1.081, s * 1.321], [0.252, 0.217, 0.024], casting);
      for (const h of [1.046, 1.124])
        rivets(b, [x - 0.08, h, s * 1.335], [0.08, 0, 0], 3, 'z', s, steel, 0.018, bright);
    }
    const turn: [number, number, number] = [0, s < 0 ? PI : 0, 0];
    b.plane(0xffffff, [1.249, 1.067, s * 1.321], 1.309, 0.119, lettering(number, '#efe5c8'), turn);
    b.plane(
      0xffffff,
      [-1.254, 1.067, s * 1.321],
      1.057,
      0.114,
      lettering('Bremse K. P.', '#e6dec3'),
      turn,
    );
    for (const x of [-0.889, 0.889]) {
      b.box(iron, [x, 0.777, s * 1.234], [0.069, 0.34, 0.059], casting);
      b.rod(0x655a4f, [x, 0.599, s * 1.214], [x * 2.35, 0.965, s * 1.214], 0.026, bright);
    }
    b.rod(0x655a4f, [-0.89, 0.599, s * 1.214], [0.89, 0.599, s * 1.214], 0.027, bright);
  }
  b.cyl(iron, [-0.864, 1.034, 1.338], 0.044, 0.157, 'z', blued);
}

export function brakeWheel(b: Batch, x: number, y: number, z: number, r = 0.207) {
  b.cyl(brass, [x, y, z], 0.05, 0.154, 'z', bright, 10);
  b.ring(red, [x, y, z], r, 0.021, 'z', paint);
  for (let i = 0; i < 3; i++) b.box(red, [x, y, z], [r * 2, 0.021, 0.027], paint, [0, 0, (i * PI) / 3]);
  b.cyl(nickel, [x, y, z], 0.026, 0.196, 'z', bright, 6);
}
