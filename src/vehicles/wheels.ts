import * as T from 'three';
import { Batch, PI, TAU } from '../render/kit.ts';
import { railSpacing } from '../railway/line.ts';
import { crankRadius } from '../railway/gear.ts';
import { turned } from './parts.ts';
import {
  iron,
  steel,
  nickel,
  red,
  black,
  oxblood,
  casting,
  blued,
  bright,
  paint,
  sides,
} from './finishes.ts';

// A machined tyre with a flange on its inboard face. The two sides of the
// engine are quartered so the drive cranks never both reach dead centre.
function wheel(b: Batch, r: number, side: number, driver: boolean, pony: boolean) {
  const z = railSpacing * 0.5 * side,
    body = driver || pony ? red : iron,
    k = driver ? 1 : 0.72;
  const phase = driver && side === 1 ? PI / 2 : 0;
  const section = [
    [-0.083, r - 0.081 * k],
    [-0.086, r + 0.014],
    [-0.08, r + 0.034],
    [-0.058, r + 0.036],
    [-0.049, r + 0.008],
    [-0.039, r],
    [0.053, r],
    [0.071, r - 0.012],
    [0.074, r - 0.058 * k],
    [0.06, r - 0.069 * k],
  ];
  if (side < 0) section.reverse();
  turned(
    b,
    0x928979,
    [0, 0, z],
    section.map(([x, y]) => [x * side, y]),
    'z',
    bright,
    driver ? 52 : 32,
  );
  const bay = [
    [-0.052, r - 0.11 * k],
    [-0.063, r - 0.094 * k],
    [-0.062, r - 0.044 * k],
    [0.066, r - 0.044 * k],
    [0.074, r - 0.061 * k],
    [0.075, r - 0.095 * k],
    [0.058, r - 0.112 * k],
    [-0.052, r - 0.11 * k],
  ];
  if (side < 0) bay.reverse();
  turned(
    b,
    body,
    [0, 0, z],
    bay.map(([x, y]) => [x * side, y]),
    'z',
    paint,
    driver ? 48 : 32,
  );

  b.ring(nickel, [0, 0, z + side * 0.073], r - 0.014, 0.008, 'z', bright, driver ? 48 : 32);
  const spokes = driver ? 16 : pony ? 10 : 9;
  for (let i = 0; i < spokes; i++) {
    const a = phase + (i * TAU) / spokes;
    const c = Math.cos(a),
      s = Math.sin(a);
    const start = 0.077 * k,
      end = r - 0.092 * k;
    b.rod(body, [c * start, s * start, z], [c * end, s * end, z], 0.028 * k, paint, 7);
    b.box(
      body,
      [(c * (start + end)) / 2, (s * (start + end)) / 2, z],
      [end - start, 0.033 * k, 0.084 * k],
      paint,
      [0, 0, a],
    );
    // Raised casting fillets at the rim.
    b.box(
      body,
      [c * (end - 0.044 * k), s * (end - 0.044 * k), z],
      [0.106 * k, 0.056 * k, 0.095 * k],
      paint,
      [0, 0, a],
    );
  }
  b.cyl(body, [0, 0, z], 0.172 * k, 0.194, 'z', paint, 24);
  b.cyl(body, [0, 0, z + side * 0.084], 0.137 * k, 0.058, 'z', paint, 20);
  b.cyl(steel, [0, 0, z + side * 0.117], 0.084 * k, 0.034, 'z', bright, 18);
  b.cyl(0x675c51, [0, 0, z + side * 0.135], 0.052 * k, 0.021, 'z', blued, 6);
  if (!driver) return;
  // Cast counterweight opposite the crank pin.
  const plate = new T.Shape(),
    arc = PI / 2;
  plate.absarc(0, 0, r - 0.089, arc - 0.733, arc + 0.733, false);
  plate.quadraticCurveTo(
    0,
    0.513,
    (r - 0.089) * Math.cos(arc - 0.733),
    (r - 0.089) * Math.sin(arc - 0.733),
  );
  const weight = new T.ExtrudeGeometry(plate, {
    depth: 0.046,
    bevelSegments: 1,
    bevelThickness: 0.006,
    bevelSize: 0.008,
    curveSegments: 12,
  });
  b.add(weight, red, [0, 0, z + side * 0.043 - 0.023], [1, 1, 1], paint, [0, 0, phase]);
  const x = crankRadius * Math.sin(phase),
    y = -crankRadius * Math.cos(phase);
  b.round(red, [x * 0.48, y * 0.48, z + side * 0.037], [0.19, 0.347, 0.117], 0.037, paint, [
    0,
    0,
    phase,
  ]);
  b.cyl(oxblood, [x, y, z + side * 0.093], 0.119, 0.061, 'z', casting);
  b.cyl(steel, [x, y, z + side * 0.164], 0.069, 0.164, 'z', bright);
}

// All wheelsets of one type share their geometry. Rotation stays per axle.
const axleModels = new Map<string, T.Group>();
export function wheels(root: T.Group, x: number, r: number, driver = false, pony = false) {
  const name = [r, driver, pony].join('|');
  let group = axleModels.get(name);
  if (!group) {
    const b = new Batch();
    b.cyl(black, [0, 0, 0], 0.083, railSpacing, 'z', blued, 12);
    for (const s of sides) wheel(b, r, s, driver, pony);
    group = b.build(root, driver ? 'Driving wheels' : pony ? 'Leading truck' : 'Wagon wheels');
    axleModels.set(name, group.clone());
  } else {
    group = group.clone();
    root.add(group);
  }
  group.position.set(x, r, 0);
  return group;
}
