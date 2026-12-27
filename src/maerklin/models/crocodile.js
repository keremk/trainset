import { crown, letter, louvres, pane, shell, sides, spoked, TAU } from '../shared/rail.js';
export const info = { kind: 'locomotive', type: 'electric', name: 'Crocodile Be 6/8', about: 'Swiss freight engine that bends in the middle, for the Gotthard line', color: 0x1f4a38, paints: [{ name: 'Frame and wheels', color: 0x5a6165 }, { name: 'Grab rails', color: 0xe8c51f }], length: 19.4, pivots: 8.6, axles: 4, axleSpan: 4, wheel: 0.68, gear: false, cab: [3.0, 3.42, 0.95, 0], headlight: 8.9, sound: 'electric', number: '13254' };
const GREEN = info.color, GREY = 0x5a6165, YELLOW = 0xe8c51f, DARK = 0x24282a;
export default function (kit) {
  const { paint, satin, casting, steel, chrome, warm, blackIron, enamel, glass, tinted } = kit.finish;
  for (const t of sides) truck(kit, t);

  // The cab in the middle rests on both trucks.
  const b = kit.batch('Crocodile cab'), L = 3.05, W = 1.46, y0 = 1.52, y1 = 3.78;
  shell(kit, b, GREEN, [-L, L], () => [[y0, W], [y1, W]], paint);
  b.box(GREY, [0, y0 - 0.06, 0], [2 * L + 0.04, 0.16, 2 * W + 0.02], satin);
  b.box(DARK, [0, 1.2, 0], [1.5, 0.5, 1.7], casting);
  for (const e of sides) {
    b.cyl(0x4b5256, [0.3 * e, 1.22, e * 0.95], 0.21, 1.5, 'x', satin, 18);
    b.box(0x4b5256, [-0.75 * e, 1.24, e * 0.98], [0.42, 0.36, 0.3], satin);
  }
  // Roof with walkways that reach over the hoods
  shell(kit, b, 0x52595d, [-3.32, 3.32], () => [[y1 - 0.01, W + 0.08], [y1 + 0.06, W + 0.1], ...crown(y1 + 0.06, W + 0.09, 0.2, 2.4, 8)], satin);
  for (const s of sides) {
    b.box(0x52595d, [s * 3.55, y1 + 0.02, 0], [0.75, 0.05, 1.9], satin);
    for (const z of [-0.7, 0.7]) b.rod(0x52595d, [s * L, 3.5, z], [s * 3.8, y1, z], 0.025, satin, 6);
  }
  for (const z of [-0.62, 0.62]) {
    b.box(0x81888b, [0, 4.02, z], [5.8, 0.03, 0.3], satin);
    for (let i = 0; i < 9; i++) b.box(0x596064, [-2.8 + i * 0.7, 3.97, z], [0.05, 0.08, 0.3], satin);
  }
  // Rivets, windows, doors and numbers
  for (const e of sides) {
    const z = e * (W + 0.002);
    for (const y of [y0 + 0.08, 2.72, y1 - 0.08]) for (let i = 0; i <= 26; i++) b.box(0x1b4031, [(i / 26 - 0.5) * 2 * (L - 0.07), y, z], [0.028, 0.028, 0.02], satin);
    pane(b, kit, { x: -e * 0.35, y: 3.24, z, w: 0.62, h: 0.56, frame: 0x163528 });
    for (const x of [-2.3, 1.75]) pane(b, kit, { x: x * e, y: 3.26, z, w: 0.36, h: 0.72, frame: 0x163528, r: 0.05 });
    for (const x of [-2.88, 2.75]) pane(b, kit, { x: x * e, y: 3.26, z, w: 0.17, h: 0.68, frame: 0x163528, r: 0.04, edge: 0.04 });
    louvres(b, kit, { x: -e * 1.5, y: 2.05, z, w: 0.52, h: 0.42, color: GREEN, dark: 0x0f241c });
    louvres(b, kit, { x: e * 1.1, y: 2.05, z, w: 0.52, h: 0.42, color: GREEN, dark: 0x0f241c });
    // Door, ladder and yellow grab rails
    const d = -e * 2.3;
    for (const u of [-0.3, 0.3]) b.box(0x163528, [d + u, 2.62, z], [0.016, 2.1, 0.012], satin);
    b.box(0xd3c69a, [d + e * 0.2, 2.6, z + e * 0.03], [0.12, 0.03, 0.03], chrome);
    for (const u of [-0.38, 0.38]) {
      b.rod(YELLOW, [d + u, 0.98, e * 1.56], [d + u, 2.95, e * 1.56], 0.028, enamel, 8);
      for (const y of [1.56, 2.95]) b.rod(YELLOW, [d + u, y, e * W], [d + u, y, e * 1.56], 0.024, enamel, 6);
    }
    for (const y of [0.62, 0.9, 1.18]) b.box(GREY, [d, y, e * 1.47], [0.62, 0.035, 0.2], satin);
    for (const u of [-0.32, 0.32]) b.box(GREY, [d + u, 1.02, e * 1.5], [0.045, 0.86, 0.045], satin);
    b.box(0xc9a24a, [-e * 0.35, 2.0, z], [0.5, 0.26, 0.02], chrome);
    b.box(0x7a5b22, [-e * 0.35, 2.0, z + e * 0.008], [0.45, 0.21, 0.02], satin);
  }
  letter(kit, b, '13254', -0.35, 2.42, W + 0.004, [0.98, 0.3], '#e9dfb8');
  letter(kit, b, 'Be 6/8 II', -0.35, 1.72, W + 0.004, [0.66, 0.17], '#e3c23a');
  for (const s of sides) {
    for (const z of [-0.98, 0.98]) {
      b.round(0x163528, [s * (L + 0.006), 3.4, z], [0.04, 0.58, 0.56], 0.02, satin);
      b.round(0xffffff, [s * (L + 0.018), 3.4, z], [0.04, 0.48, 0.46], 0.02, tinted);
    }
    b.box(0x163528, [s * (L + 0.006), 3.36, 0], [0.03, 0.72, 0.7], satin);
    // Dark bellows hide the gap to the hood in curves.
    b.box(0x16191b, [s * (L + 0.04), 2.28, 0], [0.24, 1.35, 1.9], casting);
  }
  // Roof line: red cables on insulators between the two pantographs
  for (const [z, y] of [[-0.18, 4.3], [0.16, 4.34]]) b.pipe(0xb3261f, [[-2.0, y - 0.04, z], [-1.2, y + 0.02, z], [-0.5, y - 0.05, z + 0.08], [0.3, y + 0.03, z], [1.0, y - 0.02, z - 0.06], [2.0, y, z]], 0.028, satin);
  for (const x of [-1.25, -0.6, 0, 0.55, 1.2]) for (const z of [-0.18, 0.18]) { b.cyl(0x3a3230, [x, 4.12, z], 0.085, 0.24, 'y', satin, 12); for (const v of [4.08, 4.16, 4.24]) b.cyl(0x4b3a34, [x, v, z], 0.115, 0.03, 'y', satin, 14); }
  b.round(0x4a5054, [0.25, 4.1, 0.55], [0.7, 0.2, 0.26], 0.05, satin);
  for (const s of sides) diamond(b, s * 2.62, 4.1, true);

  function diamond(q, x, y, up) {
    const iron = 0xb9bcbb, z0 = 0.62, high = up ? 1.5 : 0.36, elbow = up ? 1.08 : 1.32, mid = y + (up ? 0.86 : 0.27), top = y + high;
    for (const s of sides) {
      for (const z of [-0.7, 0.7]) { q.cyl(0x4a2c20, [x + s * 0.72, y - 0.02, z], 0.075, 0.26, 'y', satin, 12); for (const v of [-0.08, 0, 0.08]) q.cyl(0x5c3828, [x + s * 0.72, y + v, z], 0.11, 0.032, 'y', satin, 14); }
      q.box(0x8b9192, [x, y + 0.14, s * 0.7], [1.75, 0.05, 0.07], steel);
      q.box(0x8b9192, [x + s * 0.72, y + 0.14, 0], [0.07, 0.05, 1.46], steel);
      q.cyl(0x8b9192, [x + s * 0.26, y + 0.19, 0], 0.045, 1.36, 'z', steel, 10);
      q.cyl(iron, [x + s * elbow, mid, 0], 0.028, 2 * z0, 'z', chrome, 8);
      for (const z of [-z0, z0]) {
        q.rod(iron, [x + s * 0.26, y + 0.19, z], [x + s * elbow, mid, z], 0.034, chrome, 8);
        q.rod(iron, [x + s * elbow, mid, z], [x + s * 0.12, top - 0.05, z * 0.72], 0.024, chrome, 8);
      }
      // Bracing
      q.rod(iron, [x + s * elbow, mid, -z0], [x + s * 0.12, top - 0.05, z0 * 0.72], 0.013, chrome, 5);
      q.rod(iron, [x + s * elbow, mid, z0], [x + s * 0.12, top - 0.05, -z0 * 0.72], 0.013, chrome, 5);
      q.rod(iron, [x + s * 0.26, y + 0.19, s * z0], [x + s * elbow, mid, -s * z0], 0.015, chrome, 5);
      q.cyl(0x8b9192, [x + s * 0.12, top - 0.04, 0], 0.03, 1.1, 'z', steel, 8);
      q.box(0x3a3d3f, [x + s * 0.14, top + 0.015, 0], [0.08, 0.04, 1.16], blackIron);
      for (const e of sides) q.pipe(0x8b9192, [[x + s * 0.14, top + 0.01, e * 0.56], [x + s * 0.14, top - 0.01, e * 0.74], [x + s * 0.14, top - 0.14, e * 0.86]], 0.026, steel);
    }
    for (const z of [-0.12, 0.12]) q.cyl(0x5a6062, [x, y + 0.24, z], 0.035, 0.7, 'x', steel, 8);
  }
}

// One truck with its hood: two jackshafts, three driven axles and a small wheel at the end
function truck(kit, t) {
  const { paint, satin, casting, steel, chrome, warm, enamel, matte } = kit.finish;
  const b = kit.batch(t > 0 ? 'Front hood' : 'Rear hood', { truck: t });
  const R = 0.68, crank = 0.3, driven = [1.46, 3.08, 5.96], shafts = [4.55, 7.02], high = 0.94;
  const phases = [Math.PI / 2, 0];
  for (const d of driven) spoked(kit, { x: t * d, y: R, radius: R, truck: t }, { color: GREY, tire: 0xa3a5a4, spokes: 14, crank, phases, pin: 0.06, name: 'Driven wheels' });
  spoked(kit, { x: t * 7.95, y: 0.46, radius: 0.46, truck: t }, { color: GREY, tire: 0xa3a5a4, spokes: 10, name: 'Leading wheels' });
  for (const d of shafts) {
    const w = kit.moving({ x: t * d, y: high, radius: R, truck: t }, 'Jackshaft');
    for (const [k, z] of [-0.8, 0.8].entries()) {
      const e = Math.sign(z), p = phases[k];
      w.cyl(GREY, [0, 0, z], 0.36, 0.1, 'z', satin, 26);
      w.cyl(0x4b5256, [0, 0, z + e * 0.055], 0.15, 0.03, 'z', satin, 18);
      w.box(GREY, [-Math.cos(p) * 0.18, -Math.sin(p) * 0.18, z + e * 0.05], [0.3, 0.44, 0.06], satin, [0, 0, p]);
      w.cyl(0xc6c5be, [Math.cos(p) * crank, Math.sin(p) * crank, z + e * 0.13], 0.06, 0.24, 'z', chrome, 12);
    }
  }
  // All pins go round together, so one part carries the coupling rod and the slanted frame.
  for (const [k, e] of sides.entries()) {
    const c = kit.moving({ x: t * driven[2], y: R, radius: R, does: 'circle', crank, phase: phases[k], truck: t }, 'Rods');
    const z = e * 0.98, A = [t * (shafts[1] - driven[2]), high - R, z], B = [t * (shafts[0] - driven[2]), high - R, z], O = [0, 0, z];
    const brass = 0xb9a67c, bar = (p, q, h) => c.box(brass, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z], [Math.hypot(q[0] - p[0], q[1] - p[1]), h, 0.05], chrome, [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])]);
    bar(A, O, 0.12); bar(O, B, 0.12);
    bar([A[0] * 0.92, A[1], 0], [B[0] * 0.92, B[1], 0], 0.06);
    bar(O, [t * (driven[0] - driven[2]), 0, 0], 0.09);
    for (const p of [A, B, O, [t * (driven[1] - driven[2]), 0, z], [t * (driven[0] - driven[2]), 0, z]]) {
      c.cyl(brass, p, 0.13, 0.08, 'z', chrome, 16);
      c.cyl(0x6f6248, [p[0], p[1], z + e * 0.05], 0.065, 0.03, 'z', chrome, 10);
    }
  }
  // Frame between the wheels, springs, sill, sand boxes
  for (const e of sides) {
    b.box(GREY, [t * 4.9, 1.05, e * 0.6], [8.1, 0.5, 0.08], satin);
    b.box(GREY, [t * 6.0, 1.44, e * 1.16], [6.1, 0.17, 0.14], satin);
    for (const d of driven) { for (let i = 0; i < 4; i++) b.box(0x4b5256, [t * d, 1.27 + i * 0.035, e * 0.92], [1.1 - i * 0.22, 0.03, 0.1], casting); }
    for (const d of [2.28, 5.25]) { b.box(0x4b5256, [t * d, 0.9, e * 0.9], [0.22, 0.44, 0.16], satin); b.rod(0x4b5256, [t * d, 0.7, e * 0.9], [t * (d - 0.22), 0.16, e * 0.84], 0.022, satin, 6); }
    b.box(0x4b5256, [t * 6.95, 1.28, e * 0.95], [0.66, 0.18, 0.24], satin);
    // Gear housing on the side of the hood
    b.round(GREY, [t * 4.55, 1.62, e * 1.2], [2.35, 0.24, 0.2], 0.08, satin);
    for (const u of [-0.72, 0.72]) { b.cyl(GREY, [t * 4.55 + u, 1.68, e * 1.2], 0.25, 0.2, 'z', satin, 24); b.cyl(0x4b5256, [t * 4.55 + u, 1.7, e * 1.31], 0.15, 0.03, 'z', satin, 20); }
  }
  b.box(GREY, [t * 4.9, 1.2, 0], [8.1, 0.1, 1.2], satin);
  // Hood: level beside the cab, then down to the nose
  const top = (d) => (d < 6.1 ? 3.02 : 3.02 - (d - 6.1) * 0.2), W = 1.17;
  const outline = (x) => { const h = top(Math.abs(x)); return [[1.5, W], [h - 0.3, W], [h - 0.1, W - 0.1], [h, W - 0.42], [h + 0.02, 0]]; };
  const xs = [3.1, 6.1, 8.3].map((d) => t * d);
  shell(kit, b, GREEN, xs, outline, paint);
  for (const e of sides) {
    const z = e * (W + 0.002);
    for (const [d, y, w] of [[3.75, 2.42, 0.62], [4.62, 2.42, 0.62], [6.05, 2.36, 0.62], [6.85, 2.3, 0.56], [7.6, 2.18, 0.5]]) louvres(b, kit, { x: t * d, y, z, w, h: 0.5, color: GREEN, dark: 0x0f241c });
    for (const d of [3.2, 5.35, 6.45, 7.98]) for (let y = 1.62; y < top(d) - 0.34; y += 0.14) b.box(0x1b4031, [t * d, y, z], [0.028, 0.028, 0.02], satin);
    // Cooling pipes along the edge
    b.rod(0x1b4031, [t * 3.15, 2.76, e * (W + 0.04)], [t * 6.1, 2.76, e * (W + 0.04)], 0.03, satin, 8);
    b.rod(0x1b4031, [t * 6.1, 2.76, e * (W + 0.04)], [t * 8.2, 2.34, e * (W + 0.04)], 0.03, satin, 8);
    // Ribbed walkway
    for (let i = 0; i < 28; i++) { const d = 3.45 + i * 0.165; b.box(0x2a5946, [t * d, top(d) + 0.035, e * 0.42], [0.07, 0.05, 0.56], satin, [0, 0, d > 6.1 ? -t * 0.2 : 0]); }
  }
  b.box(YELLOW, [t * 4.35, 3.06, 0.35 * t], [0.26, 0.06, 0.3], enamel);
  b.box(0x1b4031, [t * 5.2, 3.05, 0], [3.4, 0.07, 0.16], satin);
  // Platform, beam, lamps and yellow rails
  const X = t * 8.98;
  b.box(GREY, [t * 8.62, 1.44, 0], [0.8, 0.1, 2.6], satin);
  b.box(GREY, [X, 1.16, 0], [0.16, 0.56, 2.7], satin);
  b.box(0x4b5256, [t * 8.86, 0.44, 0], [0.12, 0.46, 2.2], casting, [0, 0, t * 0.18]);
  b.box(0x163528, [t * 8.312, 2.05, 0], [0.02, 0.92, 0.74], satin);
  for (const z of [-0.82, 0.82]) {
    lamp(t * 8.86, 1.76, z);
    for (const [d, y] of [[8.9, 2.56], [8.42, 2.42]]) b.pipe(YELLOW, [[t * d, 1.44, z * 1.5], [t * d, y - 0.12, z * 1.5], [t * (d - 0.1), y, z * 1.5], [t * (d - 0.2), y - 0.12, z * 1.5], [t * (d - 0.2), 1.6, z * 1.5]], 0.028, enamel);
    for (const y of [0.5, 0.82, 1.12]) b.box(0x4b5256, [t * 8.62, y, z * 1.5], [0.42, 0.04, 0.24], satin);
    for (const u of [-0.22, 0.22]) b.box(0x4b5256, [t * 8.62 + u, 0.94, z * 1.6], [0.04, 0.96, 0.04], satin);
    b.cyl(GREY, [t * 9.22, 1.08, z * 1.067], 0.12, 0.34, 'x', satin, 18);
    b.cyl(0xa3a6a6, [t * 9.48, 1.08, z * 1.067], 0.075, 0.26, 'x', chrome, 12);
    b.round(0x4b5256, [t * 9.66, 1.08, z * 1.067], [0.07, 0.42, 0.5], 0.03, steel);
    b.pipe(0x17181a, [[X, 1.0, z * 0.5], [X + t * 0.2, 0.96, z * 0.5], [X + t * 0.2, 0.66, z * 0.48], [X + t * 0.08, 0.56, z * 0.45]], 0.03, satin);
  }
  lamp(t * 8.34, 2.76, 0);
  b.box(0x34373a, [X + t * 0.16, 1.08, 0], [0.24, 0.1, 0.07], casting);
  for (const z of [-0.06, 0.06]) b.rod(0x3a3d40, [X + t * 0.27, 1.06, z], [X + t * 0.23, 0.66, z], 0.022, casting, 6);
  b.cyl(0x3a3d40, [X + t * 0.23, 0.66, 0], 0.03, 0.2, 'z', casting, 8);

  function lamp(x, y, z) {
    b.cyl(0x4b5256, [x, y, z], 0.155, 0.22, 'x', satin, 22);
    b.cyl(0xb9bcbb, [x + t * 0.115, y, z], 0.155, 0.025, 'x', chrome, 22);
    b.cyl(0xffffff, [x + t * 0.128, y, z], 0.12, 0.02, 'x', warm, 20);
    b.cyl(0x4b5256, [x, y - 0.22, z], 0.045, 0.2, 'y', satin, 10);
  }
}
