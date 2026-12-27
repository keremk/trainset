import { chassis, crown, ends, shell, sides } from '../shared/rail.js';
export const info = { kind: 'wagon', type: 'coach', name: 'Start up coach', about: 'Small red and cream coach with open platforms', color: 0x9c1b2a, paints: [{ name: 'Upper walls', color: 0xe3c88f }, { name: 'Roof', color: 0x8c9194 }], length: 9.57, pivots: 4.7, axles: 2, axleSpan: 2, wheel: 0.47, number: '4107' };
const RED = info.color, CREAM = 0xe3c88f, ROOF = 0x8c9194, IRON = 0x2c2f31, WOOD = 0x93582a;
export default function (kit) {
  const b = kit.batch('Start up coach'), { paint, satin, glass, casting, matte, curtains, enamel } = kit.finish;
  const L = 3.55, W = 1.36, y0 = 1.28, belt = 2.36, y1 = 3.55, deck = 4.18;
  chassis(kit, b, 8.4, { y: 1.1 });
  for (const e of sides) for (const s of sides) b.rod(IRON, [s * 1.0, 0.98, e * 1.1], [0, 0.66, e * 1.1], 0.028, casting, 6);
  b.box(0x4a3a2c, [0, y0 - 0.02, 0], [2 * deck, 0.07, 2.5], matte);
  shell(kit, b, RED, [-L, L], () => [[y0, W], [belt, W]], paint);
  shell(kit, b, CREAM, [-L, L], () => [[belt, W - 0.012], [y1, W - 0.012]], paint);
  // Planks below, mouldings, five windows with wooden frames
  for (const e of sides) {
    const z = e * W;
    b.box(RED, [0, belt, z + e * 0.012], [2 * L + 0.05, 0.07, 0.05], satin);
    b.box(RED, [0, y0 + 0.03, z + e * 0.008], [2 * L + 0.04, 0.07, 0.04], satin);
    b.box(CREAM, [0, y1 - 0.04, z], [2 * L + 0.03, 0.08, 0.04], satin);
    for (let i = 0; i <= 10; i++) b.box(0x6d1420, [(i / 10 - 0.5) * 2 * (L - 0.02), (y0 + belt) / 2, z + e * 0.002], [0.022, belt - y0 - 0.1, 0.012], satin);
    for (let i = -2; i <= 2; i++) {
      const x = i * 1.42;
      b.box(WOOD, [x, 2.94, z + e * 0.004], [0.72, 0.94, 0.05], satin);
      b.box(0xffffff, [x, 2.95, z + e * 0.016], [0.54, 0.76, 0.05], i % 2 ? glass : curtains);
      b.box(WOOD, [x, 2.95, z + e * 0.034], [0.54, 0.035, 0.025], satin);
      b.box(WOOD, [x, 2.46, z + e * 0.03], [0.82, 0.05, 0.09], satin);
      if (i < 2) b.box(0xc7ab73, [x + 0.71, 2.94, z - e * 0.006], [0.018, 1.0, 0.012], satin);
    }
    // Two brass crests, as on the model
    for (const s of sides) b.round(0xc99a45, [s * 2.85, 2.08, z + e * 0.012], [0.34, 0.07, 0.02], 0.01, enamel);
  }
  // End walls with a door and two small windows
  for (const s of sides) {
    const x = s * (L + 0.012);
    b.box(WOOD, [x, 2.33, 0], [0.05, 2.0, 0.78], satin);
    b.box(0xffffff, [x + s * 0.02, 2.86, 0], [0.04, 0.74, 0.52], glass);
    b.box(0xb98a3a, [x + s * 0.04, 2.24, 0.3], [0.04, 0.06, 0.04], enamel);
    for (const z of [-0.88, 0.88]) { b.box(WOOD, [x, 2.94, z], [0.04, 0.86, 0.5], satin); b.box(0xffffff, [x + s * 0.012, 2.94, z], [0.04, 0.72, 0.38], glass); }
    // Red brackets under the long roof
    for (const z of [-W + 0.1, W - 0.1]) { b.pipe(RED, [[s * L, 3.1, z], [s * (L + 0.3), 3.2, z], [s * (L + 0.52), 3.52, z]], 0.035, satin); b.rod(RED, [s * L, 3.52, z], [s * (L + 0.62), 3.52, z], 0.03, satin, 6); }
    // Platform: posts, railings, chain and steps
    const p = s * (deck - 0.05);
    for (const z of [-1.18, -0.42, 0.42, 1.18]) b.rod(IRON, [p, 1.25, z], [p, 2.22, z], 0.028, satin, 6);
    for (const e of sides) {
      for (const y of [1.6, 1.92, 2.2]) b.rod(IRON, [p, y, e * 0.42], [p, y, e * 1.18], 0.02, satin, 6);
      b.pipe(IRON, [[p, 2.2, e * 1.18], [s * (deck - 0.25), 2.24, e * 1.22], [s * (deck - 0.32), 1.28, e * 1.22]], 0.022, satin);
      for (const y of [0.55, 0.88]) b.box(0x4a3a2c, [s * 3.88, y, e * 1.27], [0.5, 0.04, 0.24], matte);
      for (const u of [-0.24, 0.24]) b.rod(IRON, [s * 3.88 + u, 0.55, e * 1.38], [s * 3.88 + u, 1.25, e * 1.26], 0.018, satin, 5);
    }
    b.pipe(IRON, [[p, 2.02, -0.42], [p, 1.86, 0], [p, 2.02, 0.42]], 0.014, satin);
    b.rod(IRON, [p, 1.3, s * 0.8], [p, 2.36, s * 0.8], 0.026, satin, 6);
    b.ring(IRON, [p, 2.38, s * 0.8], 0.17, 0.022, 'y', satin);
  }
  // Roof with ventilators
  const R = 4.45;
  shell(kit, b, ROOF, [-R, R], () => [[y1 - 0.02, W + 0.14], [y1 + 0.06, W + 0.16], ...crown(y1 + 0.06, W + 0.15, 0.42, 2, 10)], satin);
  for (let i = -2; i <= 2; i++) { b.cyl(ROOF, [i * 1.42, 4.06, 0], 0.085, 0.16, 'y', satin, 14); b.cyl(0x74797c, [i * 1.42, 4.15, 0], 0.17, 0.08, 'y', satin, 16, 0.05); }
  ends(kit, b, 9.57, { beam: IRON, y: 1.05, step: false });
}
