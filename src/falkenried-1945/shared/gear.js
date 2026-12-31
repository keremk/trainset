// Wheels, axle boxes and bogies of the wagons, in the same dull paint as the rest of the train
import { dull } from './shapes.js';
export function gear(kit, { pivots, axles, axleSpan, wheel: R }) {
  const m = dull(kit), iron = 0x2b2824, dark = 0x211f1c, rim = 0x6a655d;
  const axle = (x, truck) => {
    const w = kit.moving(truck ? { x, y: R, radius: R, truck } : { x, y: R, radius: R }, 'Wagon axle');
    for (const s of [-1, 1]) {
      const z = s * 0.76;
      w.cyl(dark, [0, 0, z], R - 0.07, 0.06, 'z', m, 22);
      w.ring(rim, [0, 0, z], R - 0.045, 0.045, 'z', m);
      w.cyl(rim, [0, 0, z - s * 0.06], R, 0.03, 'z', m, 24);
      for (let i = 0; i < 4; i++) w.box(iron, [0, 0, z + s * 0.035], [2 * R - 0.16, 0.07, 0.03], m, [0, 0, (i * Math.PI) / 4]);
      w.cyl(iron, [0, 0, z + s * 0.05], 0.11, 0.1, 'z', m, 12);
    }
    w.cyl(iron, [0, 0, 0], 0.07, 1.5, 'z', m, 8);
  };
  if (axles === 2) {
    const b = kit.batch('Axle boxes');
    for (const x of [-axleSpan / 2, axleSpan / 2]) {
      axle(x);
      for (const s of [-1, 1]) {
        b.box(iron, [x, R, s * 0.98], [0.26, 0.28, 0.2], m);
        for (const k of [-1, 1]) b.rod(iron, [x + k * 0.55, 0.93, s * 0.99], [x + k * 0.14, R - 0.08, s * 0.99], 0.035, m, 5);
      }
    }
    return;
  }
  for (const truck of [1, -1]) {
    const c = (truck * pivots) / 2, b = kit.batch('Bogie', { truck });
    for (const k of [-1, 1]) axle(c + (k * axleSpan) / 2, truck);
    b.box(iron, [c, R + 0.1, 0], [0.4, 0.22, 1.9], m);
    for (const s of [-1, 1]) {
      const z = s * 0.99;
      b.box(iron, [c, R + 0.2, z], [axleSpan + 0.7, 0.13, 0.12], m);
      b.box(iron, [c, R - 0.16, z], [axleSpan * 0.5, 0.09, 0.1], m);
      for (const k of [-1, 1]) {
        const x = c + (k * axleSpan) / 2;
        b.box(dark, [x, R, z + s * 0.03], [0.27, 0.29, 0.2], m);
        b.cyl(rim, [x, R, z + s * 0.14], 0.075, 0.03, 'z', m, 12);
        b.rod(iron, [x - k * 0.12, R + 0.16, z], [c + k * axleSpan * 0.22, R - 0.16, z], 0.045, m, 5);
        b.cyl(dark, [c + k * 0.17, R + 0.02, z], 0.085, 0.26, 'y', m, 10);
      }
    }
  }
}
