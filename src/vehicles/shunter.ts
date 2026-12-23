import type * as T from 'three';
import { Batch, PI, lettering, signs } from '../render/kit.ts';
import { catalog } from '../railway/catalog.ts';
import { crankRadius } from '../railway/gear.ts';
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
import { roof, roofEnd, rivets, windowPanel } from './parts.ts';
import { boardingSteps, footplate, plate, louvres } from './motor-parts.ts';
import { wheels } from './wheels.ts';

const spec = catalog.shunter;
const enamel = spec.color;
function hood(b: Batch) {
  b.round(enamel, [0.893, 2.184, 0], [3.605, 1.278, 1.723], 0.098, paint);
  b.round(enamel, [0.887, 2.827, 0], [3.654, 0.224, 1.766], 0.102, paint);
  b.round(iron, [2.701, 2.235, 0], [0.151, 1.265, 1.596], 0.065, casting);
  b.round(black, [2.786, 2.231, 0], [0.046, 1.076, 1.401], 0.016, blued);
  for (let k = -13; k <= 13; k++) {
    b.box(0x736855, [2.819, 2.239, k * 0.049], [0.039, 1.026, 0.018], bright);
  }
  for (const s of sides) {
    b.box(brass, [2.831, 2.235, s * 0.722], [0.047, 1.057, 0.024], bright);
    b.box(brass, [2.831, 2.235 + s * 0.532, 0], [0.047, 0.027, 1.476], bright);
    b.box(iron, [2.842, 2.235 + s * 0.267, 0], [0.044, 0.023, 1.412], blued);
    b.box(black, [0.888, 1.605, 0.875 * s], [3.583, 0.106, 0.066], casting);
    for (let i = 0; i < 4; i++) {
      const x = -0.394 + i * 0.843;
      b.round(black, [x, 2.194, 0.854 * s], [0.813, 1.024, 0.048], 0.011, blued);
      b.round(enamel, [x, 2.194, 0.871 * s], [0.774, 0.984, 0.046], 0.013, paint);
      louvres(b, x, 2.258, 0.896 * s, 0.531, 0.713, 9, s, enamel);
      b.cyl(steel, [x - 0.139, 1.788, 0.912 * s], 0.021, 0.239, 'x', bright, 10);
      for (const h of [1.874, 2.513])
        b.cyl(0x897154, [x + 0.374, h, 0.912 * s], 0.032, 0.137, 'y', blued, 10);
    }
    b.rod(0xbaa379, [-0.789, 2.785, 0.926 * s], [2.645, 2.785, 0.926 * s], 0.013, bright);
    b.rod(steel, [-0.742, 2.711, 1.292 * s], [2.858, 2.711, 1.292 * s], 0.029, bright);
    b.rod(iron, [-0.742, 2.151, 1.292 * s], [2.858, 2.151, 1.292 * s], 0.021, blued);
    for (let i = 0; i < 5; i++) {
      const x = -0.699 + i * 0.884;
      b.cyl(iron, [x, 2.124, 1.294 * s], 0.031, 1.2, 'y', blued);
      b.cyl(nickel, [x, 2.708, 1.294 * s], 0.042, 0.065, 'y', bright);
      b.cyl(iron, [x, 1.611, 1.294 * s], 0.063, 0.133, 'y', casting);
    }
    for (let i = 0; i < 21; i++)
      b.box(0x514c45, [-0.68 + i * 0.168, 1.552, s * 1.081], [0.06, 0.018, 0.333], blued);
    b.ring(nickel, [1.559, 2.963, s * 0.332], 0.244, 0.018, 'y', bright, 32);
    b.cyl(iron, [1.559, 2.953, s * 0.332], 0.238, 0.046, 'y', blued, 24);
  }
  b.cyl(iron, [0.254, 3.124, 0], 0.181, 0.415, 'y', blued, 32);
  b.cyl(iron, [0.254, 3.51, 0], 0.108, 0.396, 'y', casting, 24);
  for (const h of [2.979, 3.309, 3.697])
    b.cyl(0x655847, [0.254, h, 0], h === 3.697 ? 0.134 : 0.192, 0.047, 'y', bright, 28);
  b.cyl(black, [0.254, 3.724, 0], 0.098, 0.023, 'y', casting, 24);
  plate(b, 2.866, 2.19, 0, PI / 2, spec.number);
}
function drivingCab(b: Batch) {
  const x = -1.882,
    w = 2.178;
  b.round(enamel, [x, 2.017, 0], [w, 0.98, 2.711], 0.066, paint);
  b.box(0x493729, [x, 2.501, 0], [2.16, 0.061, 2.636], casting);
  for (const s of sides) {
    const end = x + s * 1.075;
    windowPanel(
      b,
      [end, 3.057, 0],
      (s * PI) / 2,
      2.714,
      1.147,
      [-0.926, 0, 0.926],
      0.684,
      0.839,
      enamel,
      s > 0 ? 2 : -1,
    );
    roofEnd(b, end, 3.629, 2.731, 0.219, enamel);
    windowPanel(
      b,
      [x, 3.057, 1.327 * s],
      s < 0 ? PI : 0,
      w,
      1.147,
      [-0.509, 0.487],
      0.827,
      0.847,
      enamel,
      s > 0 ? 1 : 0,
    );
    b.box(enamel, [x, 3.619, s * 1.357], [2.211, 0.117, 0.059], paint);
    for (const y of [1.676, 2.487, 3.615]) {
      b.box(0xaf8142, [x, y, s * 1.372], [2.173, 0.017, 0.024], bright);
      b.box(brass, [end, y, 0], [0.097, 0.017, 2.734], bright);
    }
    const door = x - 0.509;
    b.round(enamel, [door, 2.019, s * 1.366], [0.84, 0.878, 0.051], 0.021, paint);
    b.box(black, [door + 0.402, 2.01, 1.399 * s], [0.024, 0.872, 0.016], blued);
    b.cyl(brass, [door + 0.242, 2.298, 1.427 * s], 0.028, 0.24, 'x', bright, 12);
    boardingSteps(b, door, s);
    rivets(b, [x - 0.963, 1.604, 1.357 * s], [0.111, 0, 0], 18, 'z', s, steel, 0.016);
    plate(b, x + 0.497, 2.155, 1.381 * s, s < 0 ? PI : 0, spec.number);
    b.plane(0xffffff, [x + 0.498, 1.889, 1.366 * s], 0.773, 0.139, lettering(signs.station, '#e5c185'), [
      0,
      s < 0 ? PI : 0,
      0,
    ]);
    b.round(0x613a27, [x - 0.079, 2.702, s * 0.729], [0.628, 0.183, 0.579], 0.044, casting);
    b.cyl(iron, [x + 0.17, 2.851, s * 0.774], 0.034, 0.499, 'y', casting);
    b.ring(brass, [x + 0.17, 3.081, s * 0.774], 0.167, 0.018, 'y', bright);
    b.box(iron, [x - 0.218, 3.975, s * 0.423], [0.177, 0.092, 0.032], casting);
    b.cyl(0x988567, [x - 0.119, 4.039, s * 0.421], 0.054, 0.441, 'x', bright, 16, 0.129);
  }
  plate(b, -2.988, 2.103, 0, -PI / 2, spec.number);
  roof(b, x, 3.654, 2.524, 3.023, 0.246, 0x413d37);
  b.round(enamel, [x, 4.003, 0], [1.079, 0.096, 0.672], 0.033, paint);
}
export function shunter(root: T.Group) {
  const b = new Batch(),
    r = spec.wheelRadius;
  footplate(b, spec.length, root);
  hood(b);
  drivingCab(b);
  const axles = sides.map((s) => wheels(root, (s * spec.wheelbase) / 2, r, true));
  const links = sides.map((s) => {
    b.box(red, [0, 0.929, s * 0.548], [6.15, 0.608, 0.16], paint);
    b.cyl(iron, [0, 0.801, s * 0.703], 0.286, 1.342, 'x', casting, 32);
    b.round(oxblood, [0, 0.702, s * 0.997], [1.384, 0.722, 0.309], 0.028, paint);
    for (const x of [-0.511, 0.511]) {
      b.cyl(brass, [x, 0.701, s * 1.162], 0.029, 0.064, 'z', bright, 6);
      b.box(iron, [x, 0.703, s * 1.144], [0.112, 0.483, 0.042], blued);
    }
    const rod = new Batch();
    rod.round(nickel, [0, 0, s * 1.22], [spec.wheelbase + 0.156, 0.118, 0.074], 0.03, bright);
    rod.box(oxblood, [0, 0, s * 1.261], [spec.wheelbase - 0.225, 0.041, 0.009], paint);
    for (const f of sides) {
      const x = (f * spec.wheelbase) / 2;
      rod.cyl(iron, [x, 0, s * 1.138], 0.079, 0.415, 'z', blued, 18);
      rod.cyl(steel, [x, 0, s * 1.219], 0.148, 0.109, 'z', bright, 20);
      rod.cyl(iron, [x, 0, s * 1.287], 0.073, 0.092, 'z', blued, 6);
      b.round(red, [x, 1.172, s * 0.824], [1.494, 0.084, 0.331], 0.019, paint);
      for (const t of sides) {
        b.rod(
          iron,
          [x + t * 0.678, 1.209, s * 0.878],
          [x + t * 0.677, 0.488, s * 0.877],
          0.046,
          casting,
        );
        b.box(iron, [x + t * 0.613, 0.439, s * 0.761], [0.09, 0.282, 0.127], casting);
      }
    }
    return rod.build(root, 'Diesel coupling rod');
  });
  b.build(root, 'Shunter');
  return (distance: number) => {
    for (const axle of axles) axle.rotation.z = -distance / r;
    links.forEach((g, i) => {
      const a = -distance / r + (i * PI) / 2;
      g.position.set(crankRadius * Math.sin(a), r - crankRadius * Math.cos(a), 0);
    });
  };
}
