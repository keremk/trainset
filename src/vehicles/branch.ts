import type * as T from 'three';
import { Batch, PI, lettering } from '../render/kit.ts';
import { boiler } from './boiler.ts';
import { cab } from './cab.ts';
import { runningGear } from './chassis.ts';
import { rivets, turned } from './parts.ts';
import {
  black,
  blued,
  brass,
  bright,
  casting,
  copper,
  iron,
  lining,
  paint,
  pine,
  sides,
  steel,
  trim,
} from './finishes.ts';

// A sister engine with the same chassis. Substitute a long water tank, toolbox,
// spark arrestor and coal rails. The paint mask also covers the removable tanks.
export function branchEngine(root: T.Group) {
  const b = new Batch(),
    spin = runningGear(root, b);
  boiler(b, root);
  cab(b, 'branch');
  for (const s of sides) {
    b.round(pine, [0.636, 2.184, s * 1.117], [4.377, 1.079, 0.544], 0.058, paint);
    b.round(iron, [0.636, 2.736, s * 1.122], [4.406, 0.073, 0.602], 0.026, blued);
    b.box(brass, [0.636, 2.754, s * 1.425], [4.296, 0.014, 0.017], lining);
    for (const y of [1.804, 2.599]) {
      b.box(trim, [0.636, y, s * 1.396], [4.076, 0.023, 0.014], lining);
      rivets(b, [-1.408, y < 2 ? 1.734 : 2.667, s * 1.387], [0.135, 0, 0], 31, 'z', s, steel, 0.016);
    }
    for (const x of [-1.393, 2.671]) b.box(trim, [x, 2.201, 1.396 * s], [0.024, 0.789, 0.013], lining);
    for (const x of [-0.711, 1.948]) {
      b.round(pine, [x, 2.173, s * 1.389], [0.095, 1.019, 0.05], 0.013, paint);
      rivets(b, [x, 1.882, 1.413 * s], [0, 0.124, 0], 6, 'z', s, steel, 0.019);
    }
    b.round(0x463624, [0.639, 2.211, s * 1.413], [1.895, 0.393, 0.039], 0.017, bright);
    b.plane(
      0xffffff,
      [0.639, 2.211, s * 1.436],
      1.874,
      0.375,
      lettering('BERGTALBAHN', '#f6d79a', '#34221a', 'bold', true),
      [0, s < 0 ? PI : 0, 0],
    );
    b.round(pine, [-0.704, 2.967, s * 1.158], [1.446, 0.369, 0.406], 0.025, paint);
    b.round(black, [-0.704, 3.151, s * 1.16], [1.468, 0.051, 0.435], 0.015, blued);
    for (const x of [-1.223, -0.172]) b.box(brass, [x, 3.081, s * 1.369], [0.068, 0.156, 0.037], bright);
    b.cyl(pine, [2.059, 2.828, s * 1.119], 0.244, 0.159, 'y', paint, 32);
    b.cyl(brass, [2.059, 2.923, s * 1.119], 0.252, 0.044, 'y', bright, 32);
    b.cyl(iron, [1.002, 2.919, s * 1.132], 0.131, 1.253, 'x', casting, 24);
    for (const x of [0.498, 1.518]) b.cyl(copper, [x, 2.919, s * 1.132], 0.143, 0.044, 'x', bright, 22);
    b.cyl(brass, [2.739, 2.173, s * 1.417], 0.023, 0.802, 'y', bright);
    for (let i = 0; i < 3; i++)
      b.cyl(iron, [-4.414 + i * 0.477, 3.103, 1.358 * s], 0.033, 0.418, 'y', blued);
    for (const y of [3.01, 3.226]) b.cyl(steel, [-3.947, y, 1.358 * s], 0.023, 1.017, 'x', bright);
    b.cyl(copper, [-1.552, 3.989, s * 0.878], 0.066, 0.433, 'y', bright, 20);
    b.cyl(brass, [-1.552, 4.217, s * 0.878], 0.089, 0.075, 'y', bright, 20);
  }
  turned(
    b,
    iron,
    [3.23, 3.854, 0],
    [
      [0, 0.289],
      [0.109, 0.364],
      [0.218, 0.55],
      [0.357, 0.561],
      [0.498, 0.539],
      [0.663, 0.364],
      [0.686, 0.32],
    ],
    'y',
    casting,
    54,
  );
  for (const h of [4.1, 4.327]) b.ring(brass, [3.23, h, 0], 0.557, 0.022, 'y', bright, 48);
  for (let i = 0; i < 24; i++) {
    const a = (PI * i) / 12;
    b.cyl(
      0x68543d,
      [3.23 + 0.562 * Math.sin(a), 4.217, 0.562 * Math.cos(a)],
      0.011,
      0.209,
      'y',
      blued,
      6,
    );
  }
  b.cyl(black, [3.23, 4.542, 0], 0.319, 0.008, 'y', casting, 44);
  b.ring(steel, [3.23, 4.54, 0], 0.323, 0.023, 'y', bright, 48);
  b.build(root, 'Branch engine');
  return spin;
}
