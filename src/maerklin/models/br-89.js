import { crown, ends, letter, rail, rod, shell, sides, spoked, TAU } from '../shared/rail.js';
export const info = { kind: 'locomotive', type: 'steam', name: 'BR 89 tank engine', about: 'Little black shunting engine with red wheels and all its rods', color: 0x25282b, paints: [{ name: 'Frame and wheels', color: 0xb8241f }], length: 9.57, pivots: 3.2, axles: 2, wheel: 0.55, gear: false, cab: [-1.35, 3.35, 1.2, 0], headlight: 4.2, chimney: [2.75, 4.24], sound: 'steam', number: '89 009' };
const BLACK = info.color, RED = 0xb8241f, DARK = 0x191b1d;
export default function (kit) {
  const b = kit.batch('BR 89'), { paint, satin, matte, casting, steel, chrome, warm, tinted, enamel, blackIron } = kit.finish;
  const R = 0.55, axles = [-1.87, -0.28, 1.31], crank = 0.24, cy = 2.68, r = 0.72, reach = 2.55;
  const ring = (x, y, q, n = 32) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [x, y + Math.sin(a) * q, Math.cos(a) * q]; });
  const turned = (color, at, profile, finish = satin, n = 26) => b.add(kit.loft(profile.map(([q, y]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [Math.cos(a) * q, y, Math.sin(a) * q]; })), 0xffffff), color, at, [1, 1, 1], finish);

  // Wheels, rods and pistons
  axles.forEach((x, i) => spoked(kit, { x, y: R, radius: R }, { color: RED, spokes: 11, crank, pin: i ? 0.05 : 0.11, name: 'Wheels ' + i }));
  for (const s of sides) {
    const phase = s < 0 ? Math.PI / 2 : 0, axle = { x: axles[0], y: R, radius: R, crank, phase };
    const side = kit.moving({ ...axle, does: 'circle' }, 'Coupling rod');
    rod(kit, side, s * 0.93, [0, 3.18], [0, 1.59, 3.18], { high: 0.1 });
    const main = kit.moving({ ...axle, does: 'link', length: reach }, 'Main rod');
    rod(kit, main, s * 1.02, [0, reach], [0, reach], { high: 0.11, color: 0xc4c2b9 });
    const head = kit.moving({ ...axle, does: 'slide', length: reach }, 'Crosshead'), at = axles[0] + reach;
    head.box(0x8f8d86, [at, R, s * 1.04], [0.34, 0.3, 0.12], steel);
    head.rod(0xd8d6cd, [at, R, s * 1.04], [at + 1.15, R, s * 1.04], 0.035, chrome, 10);
    const valve = kit.moving({ ...axle, does: 'slide', crank: 0.09, phase: phase + 1.4, length: 0 }, 'Valve rod');
    valve.box(0xb5b3aa, [0.95, 1.14, s * 1.04], [1.9, 0.055, 0.045], chrome);
    // What stays still: guide bars, link, cylinder and valve chest
    for (const v of [-0.19, 0.19]) b.box(0x9d9b93, [1.0, R + v, s * 1.05], [1.55, 0.05, 0.1], steel);
    b.box(BLACK, [0.22, 0.92, s * 1.0], [0.12, 0.86, 0.12], satin);
    b.round(0x8a8880, [0.02, 1.1, s * 1.05], [0.13, 0.52, 0.09], 0.04, steel);
    b.cyl(BLACK, [2.34, R, s * 1.08], 0.31, 0.98, 'x', satin, 24);
    b.round(BLACK, [2.34, R + 0.36, s * 1.06], [0.98, 0.56, 0.54], 0.07, satin);
    b.cyl(BLACK, [2.34, 1.16, s * 1.06], 0.17, 1.16, 'x', satin, 18);
    for (const u of [-0.5, 0.5]) { b.cyl(0x3a3d40, [2.34 + u, R, s * 1.08], 0.27, 0.05, 'x', steel, 22); b.cyl(0x3a3d40, [2.34 + u * 1.2, 1.16, s * 1.06], 0.11, 0.05, 'x', steel, 14); }
    b.pipe(BLACK, [[2.6, 1.3, s * 1.0], [2.78, 1.7, s * 0.96], [2.92, 2.3, s * 0.72]], 0.11, satin);
    // Red frame plates between and behind the wheels
    b.box(RED, [0, 0.86, s * 0.56], [8.3, 0.52, 0.06], satin);
    b.box(RED, [-0.3, 1.32, s * 0.62], [4.5, 0.4, 0.05], satin);
    for (const x of axles) b.box(DARK, [x, 1.18, s * 0.9], [0.7, 0.07, 0.1], casting);
    for (const x of axles) b.box(DARK, [x - 0.52, 0.5, s * 0.77], [0.12, 0.5, 0.12], casting);
    // Running board with its red edge
    b.box(BLACK, [0.42, 1.9, s * 1.12], [4.35, 0.05, 0.6], satin);
    b.box(RED, [0.42, 1.88, s * 1.43], [4.35, 0.1, 0.03], satin);
    b.box(RED, [-2.68, 1.26, s * 1.43], [2.1, 0.07, 0.04], satin);
    for (const x of [-0.9, 0.7]) b.rod(DARK, [x, 1.87, s * 1.35], [x, 1.45, s * 0.68], 0.03, satin, 6);
    b.box(BLACK, [2.9, 1.6, s * 1.05], [0.7, 0.05, 0.62], satin, [0, 0, -0.9]);
    b.box(BLACK, [3.65, 1.31, s * 0.98], [1.15, 0.05, 0.76], satin);
    // Air tank on the running board, pump, pipes and handrail along the boiler
    b.cyl(BLACK, [0.42, 2.12, s * 1.12], 0.19, 1.9, 'x', satin, 20);
    for (const u of [-0.97, 0.97]) b.ball(BLACK, [0.42 + u, 2.12, s * 1.12], [0.1, 0.19, 0.19], satin);
    for (const u of [-0.6, 0.6]) b.box(DARK, [0.42 + u, 2.12, s * 1.12], [0.06, 0.4, 0.4], satin);
    b.rod(0x9fa1a0, [-1.6, cy + 0.42, s * 0.72], [3.35, cy + 0.42, s * 0.72], 0.02, chrome, 8);
    for (const x of [-1.2, 0.1, 1.4, 2.7]) b.rod(0x9fa1a0, [x, cy + 0.4, s * 0.58], [x, cy + 0.42, s * 0.72], 0.022, chrome, 6);
    b.pipe(0x34373a, [[-1.5, 3.0, s * 0.66], [0.2, 2.98, s * 0.7], [0.4, 2.62, s * 0.76], [0.42, 2.3, s * 0.95]], 0.026, satin);
    b.pipe(0x34373a, [[1.55, 2.0, s * 0.95], [1.6, 2.35, s * 0.8], [1.62, 2.75, s * 0.75]], 0.03, satin);
    for (const u of [-0.12, 0.12]) b.cyl(BLACK, [1.72 + u, 2.22, s * 1.02], 0.1, 0.6, 'y', satin, 14);
    b.box(BLACK, [1.72, 2.2, s * 1.02], [0.42, 0.08, 0.26], satin);
  }
  // Boiler with its bands, firebox and smokebox
  b.add(kit.loft([ring(-1.78, cy, r + 0.02), ring(2.5, cy, r)], 0xffffff), BLACK, [0, 0, 0], [1, 1, 1], paint);
  b.add(kit.loft([ring(2.48, cy, r + 0.03), ring(3.56, cy, r + 0.03), ring(3.6, cy, r)], 0xffffff), 0x1e2023, [0, 0, 0], [1, 1, 1], satin);
  for (const x of [-1.3, -0.35, 0.75, 1.75]) b.cyl(0x303437, [x, cy, 0], r + 0.022, 0.05, 'x', satin, 32);
  b.box(BLACK, [-1.2, 1.75, 0], [1.3, 1.1, 1.15], satin);
  b.box(BLACK, [2.95, 1.72, 0], [1.0, 0.75, 0.9], satin);
  // Smokebox door
  b.cyl(0x1e2023, [3.6, cy, 0], r, 0.04, 'x', satin, 32);
  b.add(kit.loft([ring(3.6, cy, 0.58), ring(3.66, cy, 0.56), ring(3.74, cy, 0.4), ring(3.78, cy, 0.18), ring(3.79, cy, 0.01)], 0xffffff), 0x222528, [0, 0, 0], [1, 1, 1], satin);
  b.cyl(0x9fa1a0, [3.82, cy, 0], 0.045, 0.1, 'x', chrome, 12);
  b.rod(0x9fa1a0, [3.85, cy - 0.14, 0.05], [3.85, cy + 0.12, -0.05], 0.018, chrome, 6);
  for (const v of [-0.24, 0.24]) b.box(0x2f3336, [3.73, cy + v, 0.24], [0.04, 0.06, 0.62], satin);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.box(0x3a3e41, [3.63, cy + Math.sin(a) * 0.645, Math.cos(a) * 0.645], [0.05, 0.05, 0.05], steel, [a, 0, 0]); }
  b.stamp([3.79, cy - 0.38, 0], [0, Math.PI / 2, 0], 1, () => kit.sign(b, '89 009', [0, 0, -0.045], [0.52, 0.15], { ink: '#f0eee6', back: 'none' }));
  // Chimney, steam dome, sand dome, whistle
  turned(BLACK, [2.75, 0, 0], [[0.36, 3.3], [0.27, 3.42], [0.215, 3.55], [0.21, 4.08], [0.245, 4.12], [0.245, 4.2], [0.17, 4.21], [0.165, 4.0], [0.01, 3.98]], satin);
  turned(BLACK, [0.98, 0, 0], [[0.48, 3.3], [0.38, 3.42], [0.36, 3.86], [0.3, 4.02], [0.15, 4.1], [0.01, 4.11]], paint);
  turned(BLACK, [-0.02, 0, 0], [[0.42, 3.3], [0.32, 3.42], [0.31, 3.8], [0.33, 3.82], [0.33, 3.88], [0.2, 3.98], [0.01, 4.0]], paint);
  for (const s of sides) b.pipe(0x34373a, [[-0.02, 3.62, s * 0.3], [-0.05, 3.2, s * 0.62], [-0.08, 2.4, s * 0.77], [-0.1, 1.3, s * 0.78]], 0.028, satin);
  b.cyl(0xb7924a, [-0.62, 3.55, 0.12], 0.045, 0.3, 'y', chrome, 10);
  b.box(BLACK, [-1.0, 3.48, 0], [0.4, 0.2, 0.5], satin);
  for (const z of [-0.14, 0.14]) b.cyl(0xb7924a, [-1.0, 3.66, z], 0.05, 0.22, 'y', chrome, 10);

  // Cab: open door behind, two windows ahead
  const back = -3.62, front = -1.74, W = 1.42, foot = 1.3, sill = 2.9, top = 3.62;
  b.box(DARK, [(back + front) / 2 - 0.45, 1.36, 0], [2.8, 0.1, 2.66], satin);
  for (const s of sides) {
    const z = s * W;
    b.box(BLACK, [(-3.0 + front) / 2, (foot + sill) / 2, z], [front + 3.0, sill - foot, 0.06], paint);
    b.box(BLACK, [(back - 3.0) / 2, (foot + 2.55) / 2, z], [-3.0 - back, 2.55 - foot, 0.06], paint);
    b.box(BLACK, [(back + front) / 2, top - 0.03, z], [front - back, 0.12, 0.06], paint);
    for (const [x, w] of [[back + 0.05, 0.1], [-2.96, 0.14], [-2.32, 0.14], [front - 0.05, 0.12]]) b.box(BLACK, [x, 3.2, z], [w, 0.85, 0.06], paint);
    for (const [x, w] of [[-2.64, 0.5], [-2.03, 0.46]]) {
      b.box(0xffffff, [x, 3.24, z - s * 0.02], [w, 0.7, 0.015], tinted);
      for (const v of [2.93, 3.52]) b.box(0x34383b, [x, v, z + s * 0.035], [w, 0.045, 0.02], satin);
    }
    b.box(0x34383b, [-2.35, 2.9, z + s * 0.07], [1.2, 0.05, 0.14], satin);
    upright2(b, back + 0.02, z, s);
    upright2(b, -3.0, z, s);
    // Red steps
    for (const y of [0.55, 0.88]) b.box(RED, [-3.28, y, s * 1.34], [0.52, 0.04, 0.24], satin);
    for (const u of [-0.27, 0.27]) b.box(RED, [-3.28 + u, 0.9, s * 1.42], [0.05, 0.74, 0.04], satin);
    // End walls with round-cornered windows
    b.box(BLACK, [front - 0.02, 3.0, s * 1.06], [0.06, 1.3, 0.72], paint);
    b.round(0xffffff, [front + 0.015, 3.24, s * 1.06], [0.03, 0.56, 0.36], 0.04, tinted);
    b.round(0x34383b, [front + 0.004, 3.24, s * 1.06], [0.03, 0.64, 0.44], 0.05, satin);
    b.round(0xffffff, [back - 0.02, 3.3, s * 0.72], [0.03, 0.42, 0.5], 0.04, tinted);
    b.cyl(DARK, [-4.15, 0.62, s * 0.5], 0.05, 0.5, 'x', casting, 10);
  }
  function upright2(q, x, z, s) { q.rod(0x9fa1a0, [x, 1.5, z + s * 0.07], [x, 2.85, z + s * 0.07], 0.02, chrome, 8); for (const y of [1.5, 2.85]) q.rod(0x9fa1a0, [x, y, z], [x, y, z + s * 0.07], 0.018, chrome, 5); }
  b.box(BLACK, [back, 2.9, 0], [0.06, 1.5, 2.8], paint);
  shell(kit, b, BLACK, [back - 0.22, front + 0.3], () => [[top - 0.02, W + 0.08], [top + 0.05, W + 0.1], ...crown(top + 0.05, W + 0.09, 0.4, 2.6, 10)], paint);
  b.round(BLACK, [(back + front) / 2, 4.11, 0], [1.75, 0.12, 1.5], 0.04, satin);
  b.box(DARK, [(back + front) / 2, 4.18, 0], [1.85, 0.03, 1.62], satin);
  // Backhead
  b.cyl(DARK, [front - 0.12, cy, 0], 0.72, 0.12, 'x', satin, 26);
  b.cyl(0xffffff, [front - 0.2, cy - 0.34, 0], 0.16, 0.03, 'x', kit.glow(0xff7a2a, 3, 1), 16);
  for (const z of [-0.26, 0, 0.26]) b.cyl(0xb7924a, [front - 0.2, cy + 0.42, z], 0.085, 0.05, 'x', chrome, 14);
  b.rod(0xa52a22, [front - 0.26, cy + 0.12, -0.36], [front - 0.4, cy + 0.2, 0.3], 0.02, satin, 6);
  letter(kit, b, '89 009', -2.35, 2.32, W + 0.032, [1.06, 0.24], '#f2f1ec', 0, false);
  letter(kit, b, 'Bw Heidelberg', -2.05, 1.72, W + 0.032, [0.72, 0.11], '#f2f1ec', 0, false);
  // Coal bunker, stepped as on the model
  b.box(BLACK, [-3.92, 2.02, 0], [0.62, 1.5, 2.74], paint);
  b.box(BLACK, [-4.3, 1.9, 0], [0.34, 1.24, 2.62], paint);
  b.box(BLACK, [-3.85, 2.95, 0], [0.42, 0.5, 2.5], paint);
  const q = kit.random(5);
  for (let i = 0; i < 90; i++) b.stone(q() > 0.4 ? 0x141517 : 0x202226, [-3.85 + (q() - 0.5) * 0.34, 3.2 + q() * 0.1, (q() - 0.5) * 2.2], [0.09 + q() * 0.08, 0.08, 0.1], satin, [q() * 3, q() * 3, 0]);
  for (const s of sides) for (const y of [1.75, 2.3]) b.round(0x303437, [-4.05, y, s * 1.375], [0.4, 0.2, 0.02], 0.01, satin);
  b.cyl(RED, [-4.0, 0.58, 0], 0.27, 1.5, 'z', satin, 22);
  for (const s of sides) b.ball(RED, [-4.0, 0.58, s * 0.75], [0.27, 0.27, 0.12], satin);
  // Red buffer beams, front steps and three lamps at each end
  for (const s of sides) {
    b.box(RED, [s * 4.12, 1.04, 0], [0.14, 0.46, 2.7], satin);
    b.box(RED, [s * 3.8, 0.72, 0], [0.4, 0.5, 1.4], satin);
    for (const z of [-0.95, 0.95]) lamp(s > 0 ? 3.95 : -4.52, s > 0 ? 1.52 : 2.05, z, s);
    lamp(s > 0 ? 3.62 : -4.5, s > 0 ? 3.62 : 2.72, 0, s);
    for (const z of [-1.05, 1.05]) rail(b, kit, 0x9fa1a0, [s * 4.16, 1.28, z], [s * 4.16, 1.72, z], [s * 0.05, 0, 0], 0.018);
  }
  function lamp(x, y, z, s) {
    b.cyl(BLACK, [x, y, z], 0.13, 0.2, 'x', satin, 20);
    b.cyl(0x9fa1a0, [x + s * 0.105, y, z], 0.125, 0.02, 'x', chrome, 20);
    b.cyl(0xffffff, [x + s * 0.115, y, z], 0.1, 0.02, 'x', warm, 18);
    b.box(BLACK, [x, y - 0.16, z], [0.1, 0.14, 0.06], satin);
  }
  ends(kit, b, 9.57, { y: 1.04, color: DARK, step: false });
}
