import { catalog } from '../railway/catalog.ts';
import * as T from 'three';
import { Batch, PI } from '../render/kit.ts';
import { drivingAxles, pilot, pilotPose, type Frame } from '../railway/line.ts';
import { crank, pistonY, rodLength } from '../railway/gear.ts';
import {
  iron,
  steel,
  soot,
  casting,
  blued,
  bright,
  paint,
  sides,
  red,
  black,
  brass,
  oxblood,
  nickel,
  copper,
} from './finishes.ts';
import { buffers, rivets } from './parts.ts';
import { wheels } from './wheels.ts';

function cylinder(b: Batch, s: number) {
  const z = s * 1.117,
    x = 2.966;
  // Cylinder casing, end covers and the smaller steam valve above it.
  b.cyl(iron, [x, pistonY, z], 0.373, 1.005, 'x', blued, 44);
  b.round(iron, [x, 1.184, z], [1.013, 0.405, 0.661], 0.09, casting);
  b.cyl(0x282620, [x, 1.264, z], 0.198, 1.178, 'x', blued, 28);
  b.cyl(0x373432, [x, 1.267, z + s * 0.181], 0.034, 0.895, 'x', bright, 12);
  for (const d of sides) {
    const end = x + d * 0.497;
    b.cyl(soot, [end, pistonY, z], 0.408, 0.076, 'x', casting, 40);
    b.cyl(0x383531, [end + d * 0.043, pistonY, z], 0.335, 0.033, 'x', blued, 40);
    b.ring(0x82755e, [end + d * 0.032, pistonY, z], 0.395, 0.013, 'x', bright, 40);
    b.cyl(iron, [end + d * 0.07, pistonY, z], 0.19, 0.041, 'x', casting, 24);
    b.cyl(steel, [end + d * 0.116, pistonY, z], 0.097, 0.064, 'x', bright, 8);
    b.cyl(iron, [end + d * 0.077, 1.268, z], 0.151, 0.092, 'x', blued, 20);
    b.cyl(brass, [end + d * 0.13, 1.268, z], 0.055, 0.046, 'x', bright, 6);
    for (let i = 0; i < 14; i++) {
      const a = (i * PI) / 7;
      b.cyl(
        0x9b8c76,
        [end + d * 0.051, pistonY + 0.366 * Math.sin(a), z + 0.366 * Math.cos(a)],
        0.023,
        0.04,
        'x',
        bright,
        6,
      );
    }
    b.cyl(brass, [x + d * 0.354, 0.444, z], 0.039, 0.094, 'y', bright, 8);
    b.cyl(copper, [x + d * 0.354, 0.402, z + s * 0.049], 0.031, 0.137, 'z', bright, 8);
  }
  for (const f of [-1, 1]) {
    b.box(steel, [1.912, pistonY + f * 0.132, z], [1.072, 0.048, 0.095], bright);
    b.box(iron, [1.916, pistonY + f * 0.169, z], [1.083, 0.031, 0.114], blued);
  }
  b.cyl(0x887967, [2.424, 1.265, z], 0.057, 0.51, 'x', bright, 16);
  b.box(red, [1.427, 1.256, z], [0.089, 0.507, 0.178], casting, [0, 0, -0.18]);
  b.cyl(steel, [1.393, 1.041, z], 0.058, 0.214, 'z', bright, 6);
  b.rod(iron, [2.977, 1.38, s * 0.759], [2.977, 1.368, z], 0.123, blued);
  b.pipe(
    copper,
    [
      [2.91, 1.388, s * 1.337],
      [3.263, 1.35, s * 1.359],
      [3.34, 1.151, s * 1.423],
      [3.354, 1.05, s * 1.423],
    ],
    0.015,
    bright,
  );
}

function frame(b: Batch) {
  buffers(b, 4.52, 1.111, red);
  b.box(black, [0.06, 1.371, 0], [8.93, 0.36, 1.086], blued);
  b.round(iron, [0, 1.572, 0], [9.246, 0.112, 2.911], 0.019, casting);
  b.box(soot, [0, 1.632, 0], [9.133, 0.031, 2.823], casting);
  for (const s of sides) {
    // Deep frame plates behind the spokes, air tanks and the trailing toolbox.
    b.box(oxblood, [0, 0.991, s * 0.513], [8.748, 0.895, 0.138], casting);
    b.box(red, [0, 1.424, s * 1.383], [9.022, 0.18, 0.073], paint);
    b.box(nickel, [0, 1.579, s * 1.459], [9.043, 0.014, 0.013], bright);
    b.box(red, [0, 1.519, s * 1.45], [9.073, 0.04, 0.034], paint);
    b.box(iron, [0.389, 1.286, s * 0.811], [7.513, 0.261, 0.23], blued);
    for (const x of drivingAxles) {
      b.cyl(0x291e17, [x, 0.772, s * 0.588], 0.315, 0.096, 'z', casting, 16);
      b.box(iron, [x - 0.397, 0.388, s * 0.584], [0.633, 0.107, 0.081], blued);
      b.cyl(0x46413a, [x - 0.702, 0.478, s * 0.725], 0.071, 0.149, 'z', blued, 8);
      b.rod(oxblood, [x - 0.622, 1.408, s * 0.816], [x - 0.825, 0.721, s * 0.817], 0.049, casting);
      b.round(iron, [x - 0.787, 0.738, s * 0.722], [0.104, 0.319, 0.121], 0.029, blued);
      b.cyl(steel, [x - 0.798, 0.746, s * 0.819], 0.044, 0.054, 'z', bright, 6);
    }
    rivets(b, [-4.34, 1.436, s * 1.427], [0.174, 0, 0], 51, 'z', s, oxblood, 0.023);
    for (const x of [-4.02, -2.116, -0.413, 1.22, 2.723, 4.212]) {
      b.box(red, [x, 1.425, s * 1.423], [0.147, 0.151, 0.02], casting);
      b.cyl(steel, [x, 1.425, s * 1.438], 0.036, 0.025, 'z', bright, 6);
    }
    b.cyl(iron, [-3.724, 0.894, s * 0.854], 0.342, 1.231, 'x', casting, 32);
    for (const x of [-4.149, -3.374])
      b.cyl(oxblood, [x, 0.894, s * 0.854], 0.351, 0.084, 'x', casting, 28);
    b.round(red, [-3.992, 0.921, s * 1.171], [0.741, 0.706, 0.227], 0.035, paint);
    b.box(oxblood, [-3.992, 1.103, s * 1.291], [0.679, 0.038, 0.023], casting);
    b.box(iron, [-3.992, 0.932, s * 1.293], [0.102, 0.202, 0.036], blued);
    rivets(b, [-4.257, 0.628, s * 1.288], [0.178, 0, 0], 4, 'z', s, red, 0.029);
    // Steps and handholds are clear of the coupling rod's swept area.
    for (let j = 0; j < 4; j++) {
      const y = 0.381 + j * 0.298;
      b.round(iron, [-3.057, y, s * 1.332], [0.772, 0.05, 0.323], 0.017, casting);
      b.box(0x907453, [-3.057, y + 0.013, s * 1.494], [0.741, 0.022, 0.021], bright);
      for (let k = 0; k < 8; k++)
        b.box(0x594a35, [-3.352 + k * 0.084, y + 0.034, s * 1.338], [0.028, 0.012, 0.297], blued);
    }
    for (const x of [-3.43, -2.683]) {
      b.box(red, [x, 0.906, s * 1.312], [0.034, 1.167, 0.316], paint);
      rivets(b, [x, 0.398, s * 1.475], [0, 0.297, 0], 4, 'z', s, 0x927c5d, 0.022, bright);
    }
    b.rod(red, [3.747, 0.168, s * 0.778], [4.231, 1.074, s * 0.778], 0.057, casting);
    b.box(red, [3.748, 0.157, s * 0.778], [0.133, 0.082, 0.236], casting);
    b.pipe(
      iron,
      [
        [4.09, 0.947, s * 1.103],
        [4.155, 1.106, s * 1.273],
        [4.275, 1.312, s * 1.293],
        [4.389, 1.47, s * 1.323],
      ],
      0.045,
      blued,
    );
    cylinder(b, s);
  }
}

// A frame of the motion is defined by a crank and the crosshead constrained to the slide.
function valveGear(root: T.Group, s: number) {
  const rod = new Batch();
  const z = 0.941 * s;
  rod.round(nickel, [drivingAxles[1], 0, z], [3.526, 0.117, 0.086], 0.024, bright);
  for (const x of [-1.355, 0.375]) {
    rod.box(oxblood, [x, 0, z + s * 0.044], [1.448, 0.049, 0.008], paint);
    rod.box(steel, [x, 0.038, z + s * 0.049], [1.442, 0.009, 0.012], bright);
  }
  for (const x of drivingAxles) {
    rod.round(steel, [x, 0, z], [0.234, 0.242, 0.117], 0.039, bright);
    rod.cyl(0x796246, [x, 0, z + s * 0.048], 0.093, 0.103, 'z', bright, 16);
    rod.cyl(0x383735, [x, 0, z + s * 0.117], 0.058, 0.046, 'z', blued, 6);
    rod.cyl(brass, [x, 0.141, z], 0.029, 0.048, 'y', bright, 8);
    rod.cyl(iron, [x - 0.144, 0, z + 0.043 * s], 0.023, 0.03, 'z', blued, 6);
  }
  const coupling = rod.build(root, 'Coupling rod');
  const main = new Batch(),
    mainZ = s * 1.113;
  main.round(nickel, [rodLength * 0.5, 0, mainZ], [rodLength, 0.128, 0.081], 0.028, bright);
  main.box(0x655b4e, [rodLength * 0.51, 0, mainZ + s * 0.043], [1.98, 0.058, 0.012], blued);
  main.box(nickel, [rodLength * 0.51, 0.046, mainZ + s * 0.046], [1.991, 0.011, 0.022], bright);
  main.round(steel, [0, 0, mainZ], [0.308, 0.284, 0.141], 0.04, bright);
  for (const x of [0, rodLength]) {
    main.cyl(0x4b4339, [x, 0, mainZ], 0.093, 0.21, 'z', blued, 16);
    main.cyl(steel, [x, 0, mainZ + s * 0.111], 0.061, 0.051, 'z', bright, 6);
  }
  const link = main.build(root, 'Main rod');
  const slide = new Batch();
  slide.round(steel, [0, 0, mainZ], [0.338, 0.208, 0.172], 0.029, bright);
  slide.box(iron, [0, 0, mainZ + s * 0.087], [0.233, 0.134, 0.037], blued);
  slide.cyl(nickel, [0.497, 0, mainZ], 0.05, 0.994, 'x', bright);
  for (const t of sides)
    slide.cyl(brass, [t * 0.132, 0, mainZ + s * 0.103], 0.026, 0.03, 'z', bright, 6);
  slide.box(steel, [0, -0.124, mainZ + s * 0.112], [0.058, 0.234, 0.056], bright);
  const crosshead = slide.build(root, 'Crosshead');
  // Return crank, eccentric rod and rocking link on the outside of the main rod.
  function linkage(width: number, depth: number, name: string) {
    const b = new Batch();
    b.box(steel, [0.5, 0, depth * s], [1, width, 0.057], bright);
    b.box(0x544d42, [0.5, 0, (depth + 0.029) * s], [0.81, width * 0.38, 0.009], blued);
    return b.build(root, name);
  }
  const returnCrank = linkage(0.092, 1.221, 'Return crank');
  const eccentric = linkage(0.061, 1.284, 'Eccentric rod');
  const lever = linkage(0.094, 1.278, 'Expansion link');
  const radiusBar = linkage(0.054, 1.285, 'Radius rod');
  const union = linkage(0.057, 1.294, 'Union link');
  const rocker = linkage(0.057, 1.322, 'Combination lever');
  function joint() {
    const b = new Batch();
    b.cyl(0x756448, [0, 0, s * 1.277], 0.065, 0.149, 'z', bright, 10);
    b.cyl(nickel, [0, 0, s * 1.368], 0.039, 0.048, 'z', bright, 6);
    return b.build(root, 'Knuckle pin');
  }
  const a = joint(),
    b = joint(),
    c = joint(),
    d = joint();
  const connect = (o: T.Group, x1: number, y1: number, x2: number, y2: number) => {
    o.position.set(x1, y1, 0);
    o.scale.x = Math.hypot(x2 - x1, y2 - y1);
    o.rotation.z = Math.atan2(y2 - y1, x2 - x1);
  };
  return (distance: number) => {
    const g = crank(distance, s);
    coupling.position.set(g.x, g.y, 0);
    link.position.set(g.bigEnd, g.y, 0);
    link.rotation.z = g.angle;
    crosshead.position.set(g.crosshead, pistonY, 0);
    const reach = 1.774;
    const toe = g.returnX + Math.sqrt(reach * reach - (g.returnY - 0.979) ** 2);
    const arm = 2.255 + (g.crosshead - 1.92) * 0.26;
    connect(returnCrank, g.bigEnd, g.y, g.returnX, g.returnY);
    connect(eccentric, g.returnX, g.returnY, toe, 0.979);
    connect(lever, toe, 0.979, 1.552, 1.391);
    connect(radiusBar, 1.552, 1.32, arm, 1.264);
    connect(union, g.crosshead, 0.624, arm + 0.072, 0.592);
    connect(rocker, arm + 0.072, 0.592, arm, 1.264);
    a.position.set(g.returnX, g.returnY, 0);
    b.position.set(toe, 0.979, 0);
    c.position.set(arm, 1.264, 0);
    d.position.set(arm + 0.072, 0.592, 0);
  };
}

export function runningGear(root: T.Group, body: Batch) {
  frame(body);
  const r = catalog.engine.wheelRadius;
  const axles = drivingAxles.map((x) => wheels(root, x, r, true));
  const truck = new T.Group();
  root.add(truck);
  truck.position.x = pilot.x;
  const pony = wheels(truck, 0, pilot.radius, false, true);
  const pilotFrame = new Batch();
  pilotFrame.box(oxblood, [0, 0.586, 0], [0.573, 0.281, 1.124], casting);
  pilotFrame.cyl(black, [0, 0.722, 0], 0.137, 0.451, 'y', blued);
  pilotFrame.build(truck, 'Swivelling pilot frame');
  const gear = sides.map((s) => valveGear(root, s));
  return (s: number, p: Frame) => {
    for (const wheel of axles) wheel.rotation.z = -s / r;
    const bogie = pilotPose(s, p);
    truck.rotation.y = bogie.yaw;
    truck.position.z = bogie.offset;
    pony.rotation.z = -s / pilot.radius;
    for (const update of gear) update(s);
  };
}
