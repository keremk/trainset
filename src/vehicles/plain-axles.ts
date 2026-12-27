import type * as T from 'three';
import { Batch } from '../render/kit.ts';
import { blued, casting } from './finishes.ts';

// Two wheelsets in a plain frame, for wagons without trucks
export function plainAxles(root: T.Group, span: number, r: number) {
  const b = new Batch();
  for (const s of [-1, 1]) {
    b.box(0x292a2b, [0, r + 0.42, s * 0.98], [span + 1.5, 0.2, 0.12], casting);
    for (const f of [-1, 1]) {
      const x = (f * span) / 2;
      b.box(0x2c2d2e, [x, r + 0.05, s * 1.0], [0.34, 0.66, 0.16], casting);
      b.cyl(0x474745, [x, r, s * 1.1], 0.17, 0.12, 'z', casting, 14);
      for (let i = 0; i < 4; i++)
        b.box(0x1d1e1f, [x, r + 0.26 + i * 0.045, s * 1.05], [1.15 - i * 0.24, 0.036, 0.1], casting);
    }
  }
  b.build(root, 'Frame');
  for (const f of [-1, 1]) {
    const w = new Batch();
    w.cyl(0x26272a, [0, 0, 0], 0.08, 1.93, 'z', blued, 10);
    for (const s of [-1, 1]) {
      w.cyl(0x9ca5a5, [0, 0, 0.775 * s], r, 0.138, 'z', blued, 28);
      w.cyl(0x6a6f72, [0, 0, 0.703 * s], r + 0.032, 0.031, 'z', blued, 28);
      w.cyl(0x4b4745, [0, 0, 0.86 * s], r * 0.8, 0.03, 'z', blued, 24);
      for (let j = 0; j < 6; j++)
        w.box(0x2a2a2b, [0, 0, 0.88 * s], [r * 1.5, 0.05, 0.03], blued, [0, 0, (j * Math.PI) / 6]);
    }
    const axle = w.build(root, 'Wheelset');
    axle.position.set((f * span) / 2, r, 0);
    axle.userData.axle = true;
  }
}
