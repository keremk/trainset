import * as T from 'three';
import { Batch, PI, lettering, type V } from '../render/kit.ts';
import { catalog } from '../railway/catalog.ts';
import { truckPose, type Frame } from '../railway/line.ts';
import {
  blued,
  brass,
  bright,
  casting,
  copper,
  iron,
  lining,
  nickel,
  paint,
  red,
  sides,
  steel,
  trim,
} from './finishes.ts';
import { axleBox, boardingSteps, footplate, louvres, plate } from './motor-parts.ts';
import { windowPanel, roof, roofEnd, rivets } from './parts.ts';
import { wheels } from './wheels.ts';

const spec = catalog.electric;
const blue = spec.color;
function insulator(b: Batch, x: number, z: number) {
  b.cyl(iron, [x, 4.156, z], 0.086, 0.278, 'y', blued, 14);
  for (let i = 0; i < 5; i++)
    b.cyl(0x693225, [x, 4.217 + i * 0.051, z], 0.106, 0.048, 'y', paint, 14, 0.078);
  b.cyl(copper, [x, 4.463, z], 0.066, 0.084, 'y', bright);
}

function pantograph(b: Batch, x: number) {
  for (const s of sides) {
    const z = s * 0.646;
    for (const f of sides) {
      insulator(b, x + 0.638 * f, z);
      b.cyl(red, [x + 0.638 * f, 4.491, 0], 0.033, 1.568, 'z', paint);
    }
    b.box(red, [x, 4.491, z], [1.778, 0.053, 0.064], paint);
    for (const f of sides) {
      const a: V = [x + f * 0.391, 4.535, z],
        elbow: V = [x + f * 1.286, 5.187, z],
        c: V = [x + f * 0.128, 5.857, z * 0.74];
      b.rod(red, a, elbow, 0.039, paint);
      b.rod(red, elbow, c, 0.032, paint);
      b.rod(red, [x + f * 0.447, 4.535, z * 0.84], [x + f * 1.249, 5.177, z * 0.86], 0.018, paint);
      b.rod(
        0x83321c,
        [x + f * 0.891, 5.365, z * 0.923],
        [x - f * 0.155, 5.733, z * 0.773],
        0.016,
        paint,
      );
      b.cyl(iron, elbow, 0.063, 0.133, 'z', blued, 16);
      b.cyl(brass, [elbow[0], elbow[1], z + 0.071 * s], 0.028, 0.024, 'z', bright, 10);
      b.cyl(red, [x + f * 0.391, 4.535, 0], 0.058, 1.421, 'z', paint);
    }
    b.cyl(red, [x + 0.127 * s, 5.859, 0], 0.028, 1.939, 'z', paint);
    b.box(iron, [x + 0.127 * s, 5.907, 0], [0.082, 0.031, 1.829], blued);
    for (const f of sides)
      b.pipe(
        copper,
        [
          [x + s * 0.127, 5.909, 0.889 * f],
          [x + s * 0.127, 5.886, 1.018 * f],
          [x + s * 0.127, 5.782, 1.146 * f],
        ],
        0.022,
        bright,
      );
    b.cyl(0x5c2c22, [x, 4.597, z], 0.057, 0.713, 'x', casting);
    for (let i = -6; i <= 6; i++)
      b.ring(copper, [x + 0.046 * i, 4.597, z], 0.061, 0.009, 'x', bright, 10);
  }
  for (const f of sides) {
    b.rod(red, [x + 1.286 * f, 5.187, -0.646], [x + 1.286 * f, 5.187, 0.646], 0.027, paint);
    b.rod(red, [x + 1.286 * f, 5.187, -0.622], [x - 0.128 * f, 5.859, 0.453], 0.019, paint);
  }
}

function motorBody(b: Batch) {
  b.round(blue, [0, 2.073, 0], [9.827, 1.072, 2.692], 0.062, paint);
  b.box(0x443329, [0, 2.569, 0], [9.675, 0.099, 2.572], casting);
  b.box(blue, [0, 3.713, 0], [9.838, 0.221, 2.728], paint);
  for (const s of sides) {
    const angle = s < 0 ? PI : 0;
    windowPanel(
      b,
      [0, 3.137, s * 1.32],
      angle,
      9.81,
      1.11,
      [-4.302, -3.252, -1.354, 0, 1.354, 3.252, 4.302],
      0.756,
      0.787,
      blue,
    );
    windowPanel(
      b,
      [s * 4.876, 3.137, 0],
      (s * PI) / 2,
      2.705,
      1.11,
      [-0.872, 0, 0.872],
      0.688,
      0.817,
      blue,
      s > 0 ? 1 : -1,
    );
    roofEnd(b, 4.904 * s, 3.815, 2.728, 0.317, blue);
    for (const y of [1.759, 2.517, 2.556, 3.742]) {
      b.box(trim, [0, y, 1.358 * s], [9.78, 0.023, 0.02], lining);
      b.box(trim, [s * 4.926, y, 0], [0.022, 0.023, 2.676], lining);
    }
    for (const x of [-4.848, -3.784, -2.729, -1.975, 1.975, 2.729, 3.784, 4.848]) {
      b.box(blue, [x, 2.661, 1.371 * s], [0.064, 2.099, 0.044], paint);
      rivets(b, [x, 1.69, 1.393 * s], [0, 0.144, 0], 14, 'z', s, steel, 0.014);
    }
    b.box(iron, [0, 3.846, s * 1.396], [9.923, 0.088, 0.106], blued);
    rivets(b, [-4.716, 1.651, 1.352 * s], [0.166, 0, 0], 58, 'z', s, 0x927c53, 0.017);
    for (const f of sides) {
      louvres(b, 2.356 * f, 3.124, s * 1.369, 0.579, 0.923, 12, s, blue);
      louvres(b, 1.387 * f, 2.129, s * 1.361, 1.215, 0.546, 7, s, blue);
      b.round(blue, [f * 3.253, 2.093, s * 1.36], [0.916, 0.914, 0.041], 0.019, paint);
      b.box(0x413b32, [f * 3.743, 2.143, s * 1.371], [0.025, 1.002, 0.03], blued);
      b.cyl(brass, [f * 3.522, 2.323, s * 1.421], 0.029, 0.197, 'x', bright);
      boardingSteps(b, 3.252 * f, s);
      b.rod(steel, [f * 4.984, 3.536, s * 0.695], [f * 4.984, 2.759, s * 1.054], 0.019, blued);
      b.cyl(nickel, [f * 4.945, 3.547, s * 0.695], 0.042, 0.118, 'x', bright, 10);
      b.rod(nickel, [f * 4.936, 2.422, s * 1.191], [f * 5.017, 1.611, s * 1.323], 0.024, bright);
    }
    plate(b, 0, 2.209, s * 1.394, angle, spec.number, 1.073);
    plate(b, 4.963 * s, 2.169, 0, (s * PI) / 2, spec.number);
    b.plane(
      0xffffff,
      [0, 1.926, s * 1.367],
      1.317,
      0.145,
      lettering('BERGTALBAHN', '#f8dfac', '', 'bold', true),
      [0, angle, 0],
    );
    b.round(0x423626, [s * 4.586, 2.669, 0], [0.46, 0.227, 2.398], 0.027, casting);
    b.ring(nickel, [s * 4.367, 2.887, 0.918], 0.196, 0.021, 'y', bright);
    b.cyl(iron, [0, 0.779, s * 0.89], 0.31, 2.967, 'x', blued, 32);
    for (const x of [-1.135, 1.135]) b.cyl(steel, [x, 0.779, s * 0.89], 0.322, 0.056, 'x', bright, 28);
    b.round(iron, [0, 1.137, s * 1.125], [3.233, 0.173, 0.423], 0.016, blued);
  }
  roof(b, 0, 3.81, 10.177, 3.023, 0.325, 0x756e63);
  b.round(0x44392d, [0, 4.22, 0], [2.217, 0.171, 1.137], 0.029, casting);
  for (let i = -8; i <= 8; i++) b.box(0x847563, [i * 0.119, 4.316, 0], [0.068, 0.022, 1.087], bright);
  for (const s of sides) {
    pantograph(b, s * 3.039);
    insulator(b, s * 1.238, 0.623);
    insulator(b, s * 0.632, -0.748);
    b.cyl(copper, [s * 1.716, 4.529, 0.646], 0.024, 1.926, 'x', bright);
  }
  b.cyl(copper, [0, 4.529, 0.646], 0.026, 2.521, 'x', bright);
}

function truck(root: T.Group, sign: number) {
  const g = new T.Group(),
    b = new Batch();
  root.add(g);
  g.name = 'Swivelling motor truck';
  const half = spec.truckSpan / 2;
  const axles = sides.map((f) => wheels(g, f * half, spec.wheelRadius));
  for (const s of sides) {
    b.round(iron, [0, 0.851, s * 0.996], [3.692, 0.263, 0.124], 0.054, casting);
    b.box(0x65594c, [0, 0.987, s * 1.029], [3.692, 0.026, 0.13], blued);
    for (const f of sides) {
      axleBox(b, half * f, spec.wheelRadius, s);
      b.rod(steel, [0.119 * f, 0.362, s * 1.049], [0.984 * f, 0.593, s * 1.049], 0.032, bright);
      for (let j = 0; j < 7; j++)
        b.cyl(iron, [f * 0.247, 0.481 + j * 0.047, s * 1.09], 0.133, 0.033, 'y', blued);
    }
    b.box(iron, [0, 0.399, s * 1.087], [0.896, 0.105, 0.269], casting);
    rivets(b, [-0.371, 0.836, 1.075 * s], [0.124, 0, 0], 7, 'z', s, nickel, 0.026);
  }
  b.build(g, 'Truck springs and journals');
  return (distance: number, frame: Frame) => {
    const p = truckPose(distance, frame, (sign * spec.wheelbase) / 2, spec.truckSpan);
    g.position.set(p.x, p.y, p.z);
    g.rotation.set(0, p.yaw, p.pitch, 'YXZ');
    for (const axle of axles) axle.rotation.z = -distance / spec.wheelRadius;
  };
}

export function electric(root: T.Group) {
  const b = new Batch();
  footplate(b, spec.length, root);
  motorBody(b);
  b.build(root, 'Electric body and pantographs');
  const trucks = sides.map((s) => truck(root, s));
  return (distance: number, frame: Frame) => {
    for (const spin of trucks) spin(distance, frame);
  };
}
