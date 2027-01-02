import { profile, arcPts, PI, ONE, O } from '../shared/shapes.js';
import { endGear, transfers, plate, line, steps, iron, soot, buff, brass } from '../shared/rail.js';

export const info = {
  kind: 'locomotive', type: 'steam', name: 'Class 52 war locomotive', about: 'Ten coupled wheels, plain grey, built by the thousand from 1942', color: 0x3b3f3e,
  paints: [{ name: 'Wheels', color: 0x6e2418 }],
  length: 14.2, pivots: 6.6, axles: 2, axleSpan: 6.6, wheel: 0.7, gear: false, cab: [-3.7, 3.35, 1.18, 0], headlight: 6.9, chimney: [5.55, 4.45], sound: 'freight', number: '52 7415',
};

const body = info.color, red = info.paints[0].color, worn = 0x666762, nickel = 0xb9b8af, copper = 0xa8683e;
const axles = [-3.1, -1.45, 0.2, 1.85, 3.5], R = info.wheel, C = 0.33;

function wheels(kit, b) {
  const { casting, steel, chrome } = kit.finish;
  // The left and right cranks are a quarter turn apart. Mount each balance
  // weight opposite its crank. The polished tyre sits on the rail at y = 0.
  const weight = profile(kit, [...arcPts(0, 0, R - 0.073, 133, 227, 11),
    ...arcPts(-0.02, 0, 0.458, 242, 118, 9)], 0.106);
  for (const [i, x] of [...axles, 5.6].entries()) {
    const driver = i < axles.length, r = driver ? R : 0.425, n = driver ? 32 : 20;
    const w = kit.moving({ x, y: r, radius: r }, driver ? 'Driving axle ' + (i + 1) : 'Leading axle');
    // A single lacquer across the turning wheelset. The tyre and the
    // counterweight get their different tints from the metal and paint.
    const finish = kit.finish.lining;
    w.cyl(iron, O, 0.095, 1.52, 'z', finish, 8);
    for (const s of [1, -1]) w.stamp([0, 0, s * 0.757], [0, 0, s > 0 ? 0 : PI / 2], () => {
      const rim = (p) => s > 0 ? p : p.reverse().map(([z, rad]) => [-z, rad]);
      kit.turned(w, nickel, O, rim([[-0.077, r - 0.063], [-0.077, r + 0.028], [-0.045, r + 0.028],
        [-0.034, r], [0.064, r], [0.076, r - 0.014], [0.076, r - 0.052]]), 'z', finish, n);
      kit.turned(w, red, O, rim([[0.075, r - 0.049], [0.074, r - 0.091], [0.061, r - 0.101],
        [-0.07, r - 0.101], [-0.077, r - 0.054]]), 'z', finish, n);
      const count = driver ? 15 : 10;
      for (let j = 0; j < count; j++) {
        const a = j * 2 * PI / count;
        w.box(red, [r * 0.48 * Math.cos(a), r * 0.48 * Math.sin(a), 0],
          [r - 0.132, driver ? 0.059 : 0.046, 0.088], finish, [0, 0, a]);
      }
      w.cyl(red, O, r * 0.241, 0.189, 'z', finish, 16);
      w.cyl(buff, [0, 0, s * 0.102], r * 0.13, 0.027, 'z', finish, 12);
      if (driver) {
        w.add(weight, red, O, ONE, finish);
        w.box(red, [C * 0.5, 0, 0.039 * s], [C, 0.223, 0.106], finish);
        w.cyl(red, [C, 0, 0.039 * s], 0.128, 0.139, 'z', finish, 16);
        w.cyl(nickel, [C, 0, 0.179 * s], 0.068, 0.195, 'z', finish, 12);
      }
    });
    if (!driver) continue;
    for (const s of [-1, 1]) {
      // Brake hangers, shoes, laminated leaf springs and their straps.
      b.rod(iron, [x - 0.578, 1.48, s * 0.845], [x - 0.768, 0.457, s * 0.845], 0.035, steel, 6);
      b.add(profile(kit, [...arcPts(x, R, 0.722, 159, 196), ...arcPts(x, R, 0.784, 196, 159)], 0.098), iron, [0, 0, s * 0.756], ONE, casting);
      for (let j = 0; j < 3; j++) b.box(iron, [x, 1.481 + j * 0.044, 0.877 * s], [1.029 - j * 0.18, 0.036, 0.123], steel);
      b.box(red, [x, 1.532, 0.882 * s], [0.174, 0.192, 0.139], casting);
    }
  }

  for (const s of [1, -1]) {
    const axle = { x: axles[2], y: R, radius: R, crank: C, phase: s > 0 ? 0 : PI / 2 };
    const rod = kit.moving({ ...axle, does: 'circle' }, 'Coupling rod');
    const bar = (batch, x, length, z, h) => {
      batch.box(nickel, [x, 0, z * s], [length, h, 0.067], steel);
      batch.box(worn, [x, 0, (z + 0.034) * s], [length - 0.189, h * 0.44, 0.006], steel);
    };
    const bearing = (batch, x, z, r) => {
      batch.cyl(nickel, [x, 0, s * z], r, 0.104, 'z', steel, 16);
      batch.cyl(iron, [x, 0, s * (z + 0.065)], r * 0.69, 0.039, 'z', steel, 14);
      batch.cyl(buff, [x, 0, s * (z + 0.091)], r * 0.46, 0.03, 'z', steel, 6);
    };
    for (const [i, x] of axles.entries()) {
      if (i) bar(rod, x - axle.x - 0.825, 1.65, 0.955, 0.115);
      bearing(rod, x - axle.x, 0.955, 0.125);
    }

    // Both ends are in axle-local coordinates. The link tilts around the
    // crank pin as the crosshead slides horizontally between its guides.
    const length = 2.75, rise = 0.28;
    const main = kit.moving({ ...axle, does: 'link', length, rise }, 'Main rod');
    bar(main, length / 2, length, 1.097, 0.151);
    bearing(main, 0, 1.097, 0.161);
    bearing(main, length, 1.097, 0.119);
    const piston = kit.moving({ ...axle, does: 'slide', length, rise }, 'Crosshead');
    piston.box(worn, [length, rise, s * 1.21], [0.354, 0.254, 0.137], steel);
    piston.cyl(nickel, [length, rise, s * 1.29], 0.084, 0.057, 'z', steel, 12);
    piston.rod(nickel, [length, rise, s * 1.21], [length + 2.16, rise, s * 1.21], 0.048, steel, 10);
    for (const h of [-0.159, 0.159]) b.box(buff, [3.39, R + rise + h, s * 1.21], [2.089, 0.061, 0.108], chrome);

    // Eccentric pin on the middle driver and its return rod.
    const valve = { ...axle, phase: axle.phase + 1.36, crank: 0.19 };
    const eccentric = kit.moving({ x: axle.x, y: R, radius: R, phase: axle.phase }, 'Return crank');
    const tip = [Math.cos(1.36) * 0.19, Math.sin(1.36) * 0.19, s * 1.232];
    eccentric.rod(buff, [C, 0, tip[2]], tip, 0.055, steel, 7);
    eccentric.cyl(worn, [C, 0, s * 1.21], 0.08, 0.12, 'z', steel, 12);
    const link = kit.moving({ ...valve, does: 'link', length: 2.036, rise: 0.736 }, 'Valve linkage');
    bar(link, 1.018, 2.036, 1.26, 0.077);
    bearing(link, 0, 1.26, 0.083);
    const stem = kit.moving({ ...valve, does: 'slide', length: 2.036, rise: 0.736 }, 'Valve spindle');
    stem.cyl(nickel, [2.036, 0.736, s * 1.26], 0.083, 0.125, 'z', steel, 10);
    stem.cyl(buff, [3.26, 0.736, s * 1.26], 0.04, 2.448, 'x', steel, 8);
    b.box(iron, [2.198, 1.531, s * 1.153], [0.173, 0.708, 0.112], casting);
    b.box(worn, [2.198, 1.293, s * 1.25], [0.717, 0.065, 0.092], chrome);
  }
}

function cab(kit, b) {
  const { casting, steel, chrome, paint, matte, warm } = kit.finish;
  kit.coachRoof(b, -5.55, 4.014, 2.834, 3.014, 0.289, iron);
  b.round(soot, [-5.59, 4.398, 0], [1.01, 0.099, 0.85], 0.04, steel);
  b.round(body, [-5.59, 4.459, 0], [1.069, 0.045, 0.909], 0.02, paint);
  for (const x of [-4.396, -6.696]) {
    const yaw = x < -5.5 ? -PI / 2 : PI / 2;
    kit.roofEnd(b, x, 4.014, 2.858, 0.284, body);
    kit.windowPanel(b, [x, 3.549, 0], yaw, 2.84, 0.93, [-1.108, 1.108], 0.432, 0.602, body, -1, buff);
    if (x < -5.5) {
      for (const z of [-0.998, 0.998]) b.box(body, [x, 2.48, z], [0.072, 1.25, 0.85], paint);
    } else b.box(body, [x, 2.48, 0], [0.072, 1.25, 2.84], paint);
  }

  b.box(iron, [-5.543, 1.824, 0], [2.484, 0.118, 2.865], casting);
  for (let i = 0; i < 10; i++) b.box(0x5c4531, [-5.548, 1.893, i * 0.266 - 1.198], [2.228, 0.063, 0.254], matte);
  b.round(iron, [-4.566, 2.536, 0], [0.289, 1.24, 1.563], 0.134, casting);
  b.round(soot, [-4.71, 2.256, 0], [0.083, 0.562, 0.796], 0.04, steel);
  b.round(0xff8234, [-4.755, 2.251, 0], [0.016, 0.284, 0.556], 0.007, warm);
  for (const s of [-1, 1]) {
    const yaw = s > 0 ? 0 : PI;
    kit.windowPanel(b, [-5.55, 3.549, s * 1.413], yaw, 2.297, 0.93, [-0.493, 0.493], 0.801, 0.647, body, s > 0 ? 1 : -1, buff);
    b.box(body, [-5.55, 2.474, s * 1.414], [2.301, 1.218, 0.072], paint);
    b.box(iron, [-5.55, 3.101, s * 1.457], [2.32, 0.073, 0.059], casting);
    for (const x of [-6.647, -4.455]) {
      b.box(iron, [x, 2.499, s * 1.459], [0.083, 1.193, 0.033], casting);
      kit.rivets(b, [x, 1.97, s * 1.476], [0, 0.174, 0], 7, 'z', s, worn, 0.023);
      line(kit, b, buff, [[x, 1.944, 1.46*s], [x, 2.033, 1.549*s], [x, 2.92, 1.549*s], [x, 3.019, 1.46*s]], 0.022, chrome);
    }
    kit.rivets(b, [-6.498, 3.958, s * 1.449], [0.172, 0, 0], 12, 'z', s, worn, 0.02);
    plate(kit, b, 'Deutsche Reichsbahn', [-5.55, 2.927, 1.461*s], 1.617, 0.151, yaw, worn);
    plate(kit, b, info.number, [-5.55, 2.627, 1.461*s], 1.175, 0.264, yaw);
    plate(kit, b, 'Bw Falkenried', [-5.55, 2.283, 1.461*s], 0.89, 0.12, yaw, worn);
    b.box(red, [-5.577, 1.832, 1.432*s], [2.415, 0.111, 0.084], paint);
    b.box(iron, [-4.777, 1.27, s * 1.036], [1.254, 0.847, 0.567], casting);
    for (const x of [-5.17, -4.38]) b.box(worn, [x, 1.27, s * 1.332], [0.065, 0.814, 0.039], steel);
    steps(kit, b, -5.973, 1.362*s, red, 4, 1.527, 0.645);
    for (const x of [-5.83, -5.574, -5.331])
      b.box(iron, [x, 4.331, 0.5*s], [0.019, 0.034, 0.134], casting);

    // Dials and shut-off wheels on the backhead.
    b.cyl(brass, [-4.654, 3.135, 0.574*s], 0.154, 0.116, 'x', chrome, 16);
    b.cyl(0xe6dcc0, [-4.715, 3.135, 0.574*s], 0.125, 0.014, 'x', matte, 16);
    b.rod(iron, [-4.726, 3.135, 0.574*s], [-4.726, 3.197, 0.509*s], 0.009, steel, 5);
    b.cyl(brass, [-4.814, 2.759, 0.604*s], 0.047, 0.222, 'x', chrome, 10);
    b.ring(red, [-4.928, 2.759, 0.604*s], 0.128, 0.019, 'x', paint, 14);
    for (const a of [0, PI/2]) b.box(red, [-4.928, 2.759, 0.604*s], [0.027, 0.256, 0.019], paint, [a, 0, 0]);
  }

  // The driver leans on the sill of the open sliding window.
  const coat = 0x29333f, skin = 0xd7a079;
  kit.sections(b, coat, [[2.74, 0.179, 0.118, -5.241, 1.158], [3.069, 0.201, 0.122, -5.114, 1.259],
    [3.309, 0.228, 0.134, -5.086, 1.351], [3.37, 0.101, 0.092, -5.043, 1.408]], 12);
  for (const s of [-1, 1]) {
    const x = -5.091 + 0.163*s;
    b.rod(coat, [x, 3.298, 1.308], [x + 0.071*s, 3.209, 1.493], 0.081, matte, 9);
    b.rod(coat, [x + 0.071*s, 3.209, 1.493], [-5.043 + 0.064*s, 3.216, 1.547], 0.073, matte, 9);
    b.ball(skin, [-5.043 + 0.049*s, 3.223 + 0.02*s, 1.565], [0.066, 0.049, 0.049], matte);
  }
  b.stamp([-5.043, 3.341, 1.478], [0.081, 1.034, -0.079], () => {
    kit.face(b, O, { skin, hair: 0x543a26, moustache: true });
    kit.sections(b, coat, [[0.149, 0.1, 0.11], [0.201, 0.12, 0.125], [0.211, 0.107, 0.121], [0.212, 0, 0]], 16);
    b.cyl(iron, [0, 0.149, 0], 0.105, 0.029, 'y', casting, 16);
    b.ball(soot, [0, 0.141, 0.09], [0.101, 0.012, 0.073], steel);
    b.cyl(brass, [0, 0.165, 0.11], 0.014, 0.024, 'z', chrome, 8);
  });
}

function boiler(kit, b) {
  const { paint, casting, steel, chrome } = kit.finish;
  const centre = [0, 3.02, 0];
  b.cyl(body, [0.099, 3.02, 0], 0.9, 9.003, 'x', paint, 48);
  for (const x of [-4.265, -3.069, -1.63, -0.164, 1.274, 2.691, 4.141]) {
    kit.turned(b, iron, [x, 3.02, 0], [[-0.048, 0.899], [-0.038, 0.918], [0.038, 0.918], [0.048, 0.899]], 'x', steel, 48);
    b.cyl(0x9d8a66, [x, 3.02, 0], 0.919, 0.021, 'x', chrome, 48);
  }
  b.add(profile(kit, [[-4.429, 1.269], [-4.429, 3.02], [-1.76, 3.02], [-1.76, 1.728]], 1.796), body, O, ONE, paint);
  b.box(iron, [5.331, 1.78, 0], [1.672, 1.36, 1.252], casting);
  // Flared chimney, recessed bore, steam dome and sand box.
  kit.turned(b, soot, [5.55, 3.88, 0], [[-0.079, 0.442], [0.066, 0.414], [0.114, 0.329], [0.346, 0.286],
    [0.393, 0.304], [0.45, 0.361], [0.501, 0.364], [0.509, 0.337], [0.497, 0.288], [0.434, 0.242], [0.044, 0.234]], 'y', casting, 32);
  b.cyl(0x090909, [5.55, 4.03, 0], 0.249, 0.026, 'y', casting, 24);
  b.ring(buff, [5.55, 4.277, 0], 0.309, 0.019, 'y', chrome, 24);
  kit.turned(b, body, [-0.801, 3.798, 0], [[-0.094, 0.554], [0.105, 0.501], [0.12, 0.435],
    [0.453, 0.411], [0.502, 0.389], [0.55, 0.332], [0.596, 0.208], [0.612, 0.052], [0.613, 0]], 'y', paint, 28);
  b.ring(worn, [-0.801, 4.191, 0], 0.416, 0.021, 'y', chrome, 24);
  b.round(body, [2.4, 3.972, 0], [1.733, 0.575, 0.957], 0.131, paint);
  b.round(iron, [2.4, 4.169, 0], [1.754, 0.07, 0.971], 0.034, steel);
  for (const x of [1.966, 2.834]) {
    b.cyl(iron, [x, 4.271, 0], 0.235, 0.053, 'y', casting, 18);
    b.box(worn, [x, 4.309, 0], [0.296, 0.032, 0.046], chrome);
  }
  // Twin safety valves and the pull cord back to the cab.
  for (const x of [-3.678, -3.325]) {
    kit.turned(b, brass, [x, 3.893, 0], [[-0.027, 0.132], [0.079, 0.132], [0.084, 0.094], [0.217, 0.082],
      [0.219, 0.113], [0.266, 0.113], [0.276, 0.081], [0.367, 0.069], [0.389, 0]], 'y', chrome, 12);
    b.box(buff, [0.5 * (x - 4.399), 4.209, 0.069], [x + 4.427, 0.023, 0.034], steel);
  }
  // The door has a domed face, overlapping clamps, a wheel, hinge straps
  // and a landing under the latch, forward of the cylindrical smokebox.
  kit.turned(b, soot, centre, [[4.548, 0.886], [4.57, 0.942], [4.664, 0.942], [4.681, 0.929],
    [6.367, 0.929], [6.389, 0.949], [6.508, 0.949], [6.534, 0.858], [6.537, 0]], 'x', casting, 48);
  kit.turned(b, iron, centre, [[6.524, 0.825], [6.572, 0.825], [6.592, 0.792], [6.621, 0.785],
    [6.667, 0.693], [6.723, 0.47], [6.743, 0.21], [6.746, 0]], 'x', paint, 48);
  for (const x of [4.632, 6.471]) b.ring(worn, [x, 3.02, 0], 0.948, 0.017, 'x', chrome, 40);
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6;
    b.stamp([6.574, 3.02 + Math.cos(a) * 0.809, Math.sin(a) * 0.809], [a, 0, 0], () => {
      b.box(soot, O, [0.096, 0.194, 0.074], casting);
      b.cyl(buff, [0.059, 0.04, 0], 0.031, 0.049, 'x', chrome, 6);
    });
  }
  for (const y of [2.783, 3.237]) {
    b.box(soot, [6.702, y, -0.541], [0.062, 0.071, 0.509], steel);
    b.cyl(worn, [6.677, y, -0.786], 0.052, 0.152, 'y', chrome, 12);
  }
  b.cyl(buff, [6.799, 3.02, 0], 0.083, 0.188, 'x', chrome, 12);
  b.ring(soot, [6.833, 3.02, 0], 0.218, 0.023, 'x', steel, 24);
  for (const a of [0.28, 1.851]) b.box(worn, [6.833, 3.02, 0], [0.028, 0.461, 0.03], steel, [a, 0, 0]);
  plate(kit, b, info.number, [6.736, 3.462, 0], 1.002, 0.22, PI/2);
  b.box(iron, [6.649, 2.079, 0], [0.521, 0.073, 1.35], steel);
  for (const s of [-1, 1]) {
    b.rod(iron, [6.308, 1.712, s*0.49], [6.786, 2.067, s*0.49], 0.048, casting, 8);
    b.rod(buff, [6.677, 2.484, s*0.49], [6.811, 2.484, s*0.49], 0.023, chrome, 6);
  }
  b.rod(buff, [6.809, 2.484, -0.503], [6.809, 2.484, 0.503], 0.024, chrome, 7);
}

function fittings(kit, b, s) {
  const { paint, casting, chrome, steel, warm } = kit.finish;
  // Pipework follows the curve of the boiler. Copper and brass are left
  // exposed only on the small fittings, collars and feed line.
  const path = (c, pts, r, m = steel) => line(kit, b, c, pts.map(([x, y, z]) => [x, y, z*s]), r, m);
  for (const x of [1.821, 2.986]) {
    const d = x < 2.4 ? -0.267 : 0.267;
    path(iron, [[x, 3.933, 0.43], [x + d, 3.769, 0.684], [x + d, 3.066, 0.961],
      [x + d*2, 2.453, 1.021], [x + d*3, 1.75, 0.849]], 0.043, casting);
    b.cyl(brass, [x+d, 3.068, 0.96*s], 0.065, 0.133, 'y', chrome, 8);
  }
  path(worn, [[-4.428, 3.469, 0.968], [3.828, 3.469, 0.968], [4.528, 3.469, 0.946], [4.774, 3.398, 0.783]], 0.028, chrome);
  path(iron, [[-4.431, 2.54, 1.008], [-2.341, 2.54, 1.008], [-1.532, 2.621, 1.008],
    [3.803, 2.627, 1.008], [4.41, 2.842, 0.906], [4.64, 3.149, 0.879]], 0.066);
  path(copper, [[-4.43, 2.308, 1.018], [-1.468, 2.308, 1.018], [-1.065, 2.437, 1.018],
    [2.921, 2.437, 1.018], [3.561, 2.322, 1.018], [3.871, 2.313, 1.057]], 0.029, chrome);
  for (const x of [-4.119, -2.874, -1.574, -0.423, 0.799, 2.321, 3.709, 4.379]) {
    b.rod(iron, [x, 3.469, 0.723*s], [x, 3.469, 0.981*s], 0.026, steel, 7);
    b.cyl(buff, [x, 3.469, 0.968*s], 0.044, 0.064, 'x', chrome, 10);
    if (x > 4) continue;
    const h = x < -1.6 ? 2.54 : 2.623;
    b.cyl(worn, [x, h, 1.008*s], 0.083, 0.089, 'x', chrome, 12);
    b.box(iron, [x, h, 0.903*s], [0.078, 0.052, 0.238], casting);
  }
  if (s === 1) {
    // Air compressor with a finned lower cylinder.
    kit.turned(b, iron, [3.934, 2.028, 1.239], [[0, 0.204], [0.526, 0.201], [0.531, 0.252],
      [0.611, 0.252], [0.617, 0.203], [1.044, 0.203], [1.056, 0.224], [1.116, 0.224], [1.132, 0]], 'y', casting, 18);
    for (let i = 0; i < 6; i++) b.cyl(worn, [3.934, 2.088 + 0.085*i, 1.239], 0.223, 0.028, 'y', steel, 16);
    path(copper, [[3.934, 3.121, 1.239], [3.773, 3.334, 1.239], [3.483, 3.092, 1.22], [3.529, 2.652, 0.99]], 0.033, chrome);
  }
  // Witte deflectors with a folded rim and standoff struts.
  for (const x of [5.066, 6.234]) for (const y of [3.035, 3.598]) {
    b.rod(iron, [x, y, 0.639*s], [x, y + 0.055, 1.339*s], 0.034, steel, 6);
  }
  const edge = [[-0.934, -0.379], [-0.823, -0.626], [0.654, -0.626], [0.914, -0.369],
    [0.914, 0.453], [0.811, 0.573], [-0.934, 0.573]];
  b.stamp([5.649, 3.276, 1.329*s], [-0.089*s, 0, 0], () => {
    b.add(profile(kit, edge, 0.042), body, O, ONE, paint);
    for (const [i, a] of edge.entries()) b.rod(iron, [...a, 0.021*s], [...edge[(i+1)%edge.length], 0.021*s], 0.022, steel, 6);
    for (const x of [-0.562, 0.574]) kit.rivets(b, [x, -0.509, s*0.021], [0, 0.251, 0], 5, 'z', s, worn, 0.02);
  });
  // Hooded lamps, brackets and grab irons.
  const z = 0.987*s;
  b.box(iron, [6.499, 1.499, z], [0.114, 0.608, 0.122], casting);
  b.box(iron, [6.549, 1.718, z], [0.387, 0.065, 0.224], steel);
  kit.turned(b, soot, [6.58, 1.921, z], [[-0.215, 0], [-0.159, 0.169], [-0.104, 0.214],
    [0.136, 0.214], [0.15, 0.164]], 'x', casting, 20);
  b.ring(buff, [6.717, 1.921, z], 0.188, 0.021, 'x', chrome, 20);
  b.cyl(0xffe6ad, [6.722, 1.921, z], 0.167, 0.033, 'x', warm, 20);
  b.box(iron, [6.763, 2.089, z], [0.286, 0.048, 0.389], casting, [0, 0, -0.267]);
  path(buff, [[6.449, 1.233, 1.304], [6.452, 1.792, 1.364], [6.219, 2.178, 1.364], [5.833, 2.014, 1.364], [5.54, 1.76, 1.364]], 0.024, chrome);
}

export default function (kit) {
  const b = kit.batch('Class 52'), { casting, paint, steel, chrome } = kit.finish;
  transfers(kit, b, 3);
  endGear(kit, b, info.length, red, [1]);
  b.box(red, [-6.644, 1.074, 0], [0.151, 0.427, 2.612], casting);
  b.box(iron, [-6.827, 1.038, 0], [0.523, 0.153, 0.26], steel);
  b.box(soot, [-0.358, 1.656, 0], [11.539, 0.421, 1.412], casting);
  b.box(iron, [6.472, 1.298, 0], [0.484, 0.156, 2.94], steel);
  for (const s of [-1, 1]) {
    b.box(red, [0, 1.057, s*0.534], [13.241, 0.813, 0.139], casting);
    b.box(red, [-0.088, 1.441, s*0.663], [12.613, 0.093, 0.227], casting);
    b.box(iron, [0.348, 1.943, s*1.065], [9.754, 0.139, 0.919], casting);
    b.box(red, [0.348, 1.921, s*1.503], [9.754, 0.141, 0.076], paint);
    b.box(buff, [0.348, 1.992, s*1.515], [9.777, 0.022, 0.052], chrome);
    b.box(iron, [5.813, 1.627, s*1.137], [1.451, 0.112, 0.783], casting, [0, 0, -0.462]);
    b.box(red, [5.813, 1.611, s*1.51], [1.464, 0.108, 0.061], paint, [0, 0, -0.462]);
    for (let i = 0; i < 10; i++) {
      const x = -4.182 + i*1.012;
      kit.rivets(b, [x, 1.928, 1.541*s], [0.337, 0, 0], 3, 'z', s, 0xb36341, 0.021);
      b.rod(iron, [x, 1.254, 0.555*s], [x, 1.878, 1.416*s], 0.049, casting, 7);
    }

    // Air receivers are slung from the running boards.
    const tx = s < 0 ? 0.061 : -2.849;
    b.cyl(iron, [tx, 1.674, 1.159*s], 0.211, 2.069, 'x', casting, 20);
    for (const x of [tx - 0.813, tx + 0.813]) b.cyl(worn, [x, 1.674, 1.159*s], 0.223, 0.066, 'x', steel, 18);

    // Cylinders, facing plates, bolted covers and steam delivery pipes.
    for (const [y, r, z] of [[0.98, 0.403, 1.169], [1.513, 0.234, 1.128]]) {
      const at = [5.071, y, z*s];
      kit.turned(b, iron, at, [[-0.779, 0], [-0.779, r*0.652], [-0.681, r*0.696], [-0.651, r], [0.593, r],
        [0.657, r*0.891], [0.691, r*0.633], [0.708, 0]], 'x', casting, 24);
      b.cyl(worn, [4.507, y, z*s], r+0.006, 0.041, 'x', steel, 24);
      b.cyl(worn, [5.571, y, z*s], r+0.006, 0.041, 'x', steel, 24);
      b.ring(buff, [5.736, y, z*s], r*0.817, 0.021, 'x', chrome, 20);
      for (let j = 0; j < 8; j++) b.cyl(buff, [5.762, y + Math.cos(j*PI/4)*r*0.661, (z + Math.sin(j*PI/4)*r*0.661)*s], 0.024, 0.079, 'x', steel, 6);
    }
    line(kit, b, iron, [[5.315, 1.581, 1.107*s], [5.383, 2.343, 1.107*s], [5.319, 2.718, 0.996*s], [5.277, 2.892, 0.821*s]], 0.132, casting, 12);
    b.cyl(worn, [5.377, 2.297, 1.111*s], 0.157, 0.084, 'y', chrome, 14);
    fittings(kit, b, s);
  }
  boiler(kit, b);
  cab(kit, b);
  wheels(kit, b);
}
