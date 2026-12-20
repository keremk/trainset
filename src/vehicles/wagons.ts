import * as T from 'three';
import { Batch, blackIron, matte } from '../render/kit.ts';
import type { Car } from '../railway/line.ts';
import { wheels } from './wheels.ts';
import { iron, sides } from './finishes.ts';
import { tanker } from './tanker.ts';
import { boxcar } from './boxcar.ts';
import { coach } from './coach.ts';
import { underframe } from './underframe.ts';

export function wagon(root: T.Group, car: Car, index: number) {
  const b = new Batch();
  underframe(
    b,
    car.length,
    car.wheelbase,
    ['K  •  12 590 kg', 'G  •  8 930 kg', 'BCi  •  14 330 kg'][index - 1],
  );
  [tanker, boxcar, coach][index - 1](b);
  b.build(root, car.id);
  const axles = sides.map((s) => wheels(root, (s * car.wheelbase) / 2, car.wheelRadius));
  return (distance: number) => {
    for (const g of axles) g.rotation.z = -distance / car.wheelRadius;
  };
}

export function logs(parent: T.Group) {
  const b = new Batch();
  underframe(b, 9.5, 5.2, 'S  •  9 200 kg');
  for (const s of sides) {
    wheels(parent, s * 2.6, 0.49);
    for (const x of [-3.6, -1.22, 1.22, 3.6])
      b.box(iron, [x, 2.11, s * 1.334], [0.099, 1.616, 0.121], blackIron);
  }
  for (let i = 0; i < 14; i++) {
    const y = 1.556 + Math.floor(i / 5) * 0.443,
      z = ((i % 5) - 2) * 0.503 + (i > 9 ? 0.231 : 0);
    const l = 7.607 + 0.394 * Math.sin(i * 5);
    b.cyl(0x523522, [0, y, z], 0.245, l, 'x', matte, 10);
    for (const s of sides) b.cyl(0xd0a76e, [(s * l) / 2, y, z], 0.214, 0.018, 'x', matte, 10);
  }
  b.build(parent, 'Timber on the siding');
}
