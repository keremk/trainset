import { auroraSides, underframe, NIGHT } from '../shared/aurora.js';
import { winter } from '../shared/winter.js';
export const info = { kind: 'locomotive', type: 'diesel', name: 'Night train diesel', about: 'Nordic diesel with northern lights along its sides', color: 0x14305e, paints: [{ name: 'Roof', color: 0x3c4148 }], length: 17.6, pivots: 9.4, axles: 4, axleSpan: 2.6, wheel: 0.5, cab: [7.4, 2.95, 0, 0], headlight: 8.75, sound: 'diesel', number: '2829' };
export default function (kit) {
  const b = kit.batch('Night train diesel'), F = winter(kit), skin = kit.finish.paint, { satin, tinted, blackIron, chrome, warm, enamel, glass } = kit.finish;
  const L = 8.45, W = 1.5;
  kit.hull(b, NIGHT, [[0.95, -L + 0.25, L - 0.25, W - 0.04, 0.35], [1.1, -L, L, W, 0.38], [2.2, -L - 0.02, L + 0.02, W, 0.38], [2.35, -L + 0.05, L - 0.05, W, 0.38], [3.35, -L + 0.62, L - 0.62, W - 0.05, 0.42]], skin);
  kit.hull(b, 0x3c4148, [[3.35, -L + 0.62, L - 0.62, W - 0.05, 0.42], [3.62, -L + 0.85, L - 0.85, W - 0.22, 0.42], [3.82, -L + 1.2, L - 1.2, W - 0.62, 0.4]], satin);
  underframe(kit, b, 17.6);
  auroraSides(kit, b, { half: 7.3, wide: W, from: 1.02, top: 3.32, side: (y) => W - Math.max(0, y - 2.35) * 0.05 });
  for (const s of [-1, 1]) {
    // Windscreens, lamps, plough
    b.round(0x101418, [s * (L - 0.3), 2.86, 0], [0.12, 0.86, 2.5], 0.05, satin, [0, 0, s * 0.53]);
    for (const z of [-0.6, 0.6]) b.round(0xffffff, [s * (L - 0.27), 2.88, z], [0.12, 0.7, 1.08], 0.04, tinted, [0, 0, s * 0.53]);
    for (const z of [-1.02, 1.02]) { b.round(0x15191d, [s * (L + 0.02), 1.75, z], [0.07, 0.34, 0.56], 0.05, satin); b.cyl(0xffffff, [s * (L + 0.06), 1.78, z - 0.12 * Math.sign(z)], 0.1, 0.05, 'x', warm, 14); b.cyl(0xb3231d, [s * (L + 0.06), 1.78, z + 0.13 * Math.sign(z)], 0.075, 0.05, 'x', enamel, 12); }
    b.cyl(0xffffff, [s * (L - 0.78), 3.52, 0], 0.13, 0.12, 'x', warm, 14);
    b.box(0xd9a63a, [s * (L + 0.02), 1.28, 0], [0.05, 0.16, 2.3], enamel);
    for (const z of [-1, 1]) b.box(0x26282b, [s * (L + 0.02), 0.52, z * 0.68], [0.08, 0.62, 1.45], blackIron, [0, z * s * -0.26, 0]);
    b.ball(0xf4f7fb, [s * (L + 0.05), 0.42, 0], [0.18, 0.2, 1.2], F.snow);
    // Sides: cab doors, windows, grilles, handrails
    for (const e of [-1, 1]) {
      const z = e * (W + 0.005);
      b.round(0xffffff, [s * 7.15, 2.72, z], [0.95, 0.68, 0.05], 0.03, tinted);
      b.box(0x0e1c33, [s * 6.05, 2.15, z], [0.74, 2.0, 0.04], satin);
      b.round(0xffffff, [s * 6.05, 2.72, z + e * 0.01], [0.5, 0.62, 0.05], 0.03, tinted);
      for (const x of [5.6, 6.5]) b.rod(0xd8d8d2, [s * x, 1.2, z + e * 0.06], [s * x, 2.5, z + e * 0.06], 0.02, chrome, 6);
      for (let i = 0; i < 3; i++) b.box(0x2a2c2f, [s * 6.05, 0.9 - i * 0.25, e * 1.38], [0.6, 0.05, 0.3], blackIron);
    }
  }
  for (const e of [-1, 1]) {
    for (let k = 0; k < 3; k++) { const x = -3.1 + k * 3.1; b.box(0x1a2028, [x, 3.0, e * (W - 0.02)], [2.3, 0.55, 0.06], satin); for (let i = 0; i < 9; i++) b.box(0x3b434d, [x, 2.77 + i * 0.058, e * (W + 0.015)], [2.2, 0.025, 0.05], satin); }
    kit.sign(b, 'SANTA CLAUS NIGHT TRAIN', [0, 2.02, e * (W + 0.02)], [7.2, 0.5], { ink: '#ffffff', back: 'none', turn: e > 0 ? 0 : kit.PI });
  }
  for (const x of [-3.4, 0, 3.4]) { b.cyl(0x2c3036, [x, 3.86, 0], 0.75, 0.16, 'y', blackIron, 24); for (let i = 0; i < 6; i++) b.box(0x50565e, [x, 3.95, 0], [1.4, 0.02, 0.05], satin, [0, (i * kit.PI) / 6, 0]); }
  b.box(0x2c3036, [1.75, 3.95, 0.35], [0.7, 0.3, 0.4], blackIron);
  for (const [x, w] of [[-5.6, 1.5], [5.4, 1.4], [-1.7, 0.9]]) b.ball(0xf4f7fb, [x, 3.8, 0], [w, 0.12, 0.8], F.snow);
}
