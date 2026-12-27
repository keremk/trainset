import { wood, thing } from '../shared/western.js';

export const info = {
  kind: 'building', type: 'railway',
  name: 'Railroad water tank',
  about: 'Redwood staves on a heavy timber frame, with a spout that swings to the engine',
  color: 0x7b4a33,
  paints: [{ name: 'Frame', color: 0x5f4c3a }],
};

export default function (kit) {
  const b = kit.batch('Water tank'), m = wood(kit), { matte, satin, blackIron } = kit.finish;
  const c = 0x7b4a33, t = 0x5f4c3a, H = 4.6, R = 2.65, h = 4.1;
  for (const x of [-1.6, 0, 1.6])
    for (const z of [-1.6, 0, 1.6]) {
      b.box(0x857c6d, [x, 0.15, z], [0.6, 0.3, 0.6], kit.finish.stone);
      b.box(t, [x, H / 2, z], [0.32, H, 0.32], matte);
    }
  for (const z of [-1.6, 0, 1.6]) b.box(t, [0, H + 0.02, z], [5, 0.34, 0.32], matte);
  for (let i = 0; i < 9; i++) b.box(t, [-2.2 + i * 0.55, H + 0.3, 0], [0.16, 0.24, 5], matte);
  for (const s of [-1, 1]) {
    for (const [p, q] of [[-1.6, 0], [0, 1.6]]) {
      b.rod(t, [p, 0.4, s * 1.78], [q, H - 0.3, s * 1.78], 0.07, matte, 4);
      b.rod(t, [q, 0.4, s * 1.78], [p, H - 0.3, s * 1.78], 0.07, matte, 4);
      b.rod(t, [s * 1.78, 0.4, p], [s * 1.78, H - 0.3, q], 0.07, matte, 4);
      b.rod(t, [s * 1.78, 0.4, q], [s * 1.78, H - 0.3, p], 0.07, matte, 4);
    }
  }
  b.cyl(0x86705a, [0, H + 0.46, 0], R + 0.12, 0.1, 'y', matte, 32);
  const base = H + 0.5;
  // Staves
  b.cyl(c, [0, base + h / 2, 0], R, h, 'y', m.planks, 40, R - 0.08);
  for (let i = 0; i < 36; i++) { const a = (i / 36) * kit.TAU; b.box([0x7b4a33, 0x6d4230, 0x87553b][i % 3], [Math.cos(a) * (R - 0.02), base + h / 2, Math.sin(a) * (R - 0.02)], [0.06, h, 0.44], m.planks, [0, -a, 0]); }
  for (let i = 0; i < 8; i++) b.cyl(0x2d2925, [0, base + 0.2 + Math.pow(i / 7, 1.25) * (h - 0.45), 0], R + 0.035, 0.05, 'y', blackIron, 40);
  // Roof with a hatch and a ball
  b.cyl(0x5b5048, [0, base + h + 0.72, 0], R + 0.4, 1.5, 'y', m.shingle, 24, 0.12);
  b.ball(0xc9a24e, [0, base + h + 1.6, 0], [0.16, 0.2, 0.16], satin);
  b.box(t, [-1.2, base + h + 0.78, 0.4], [0.8, 0.12, 0.8], m.planks, [0, 0, 0.5]);
  // Spout towards +z, with its counterweight
  b.cyl(0x3a3733, [0, base + 0.35, R + 0.25], 0.2, 0.7, 'z', blackIron, 12);
  b.pipe(0x3a3733, [[0, base + 0.35, R + 0.55], [0, base + 0.85, R + 0.8], [0, base + 2.2, R + 0.95]], 0.17, blackIron);
  b.cyl(0x3a3733, [0, base + 2.35, R + 0.96], 0.26, 0.4, 'y', blackIron, 12, 0.2);
  b.rod(t, [-0.35, base + h - 0.2, R - 0.1], [-0.35, base + h - 0.2, R + 1.35], 0.05, matte, 5);
  b.rod(t, [0.35, base + h - 0.2, R - 0.1], [0.35, base + h - 0.2, R + 1.35], 0.05, matte, 5);
  b.rod(0x2a2622, [0, base + h - 0.2, R + 1.3], [0, base + 2.4, R + 1.0], 0.015, blackIron, 4);
  b.cyl(0x2a2622, [0.62, base + 1.6, R + 0.2], 0.18, 0.5, 'y', blackIron, 10);
  // Ladder and a gauge board
  for (const x of [-0.24, 0.24]) b.rod(0x8a7355, [R + 0.35, 0.1, x], [R + 0.12, base + h + 0.3, x], 0.03, matte, 4);
  for (let i = 0; i < 24; i++) b.rod(0x8a7355, [R + 0.34 - i * 0.0095, 0.35 + i * 0.37, -0.24], [R + 0.34 - i * 0.0095, 0.35 + i * 0.37, 0.24], 0.018, matte, 4);
  b.box(0xe9e2cf, [-R - 0.05, base + h / 2, 0], [0.05, h - 0.5, 0.35], satin);
  for (let i = 0; i < 7; i++) b.box(0x23201e, [-R - 0.08, base + 0.5 + i * 0.52, 0.06], [0.02, 0.05, 0.2], matte);
  // Pump gear in the frame and puddles of small things
  b.cyl(0x3a3733, [0, 2.3, 0], 0.16, 4.6, 'y', blackIron, 10);
  thing.barrel(b, kit, 2.5, 0, -2.3);
  thing.crate(b, kit, -2.6, 0, 2.2, 0.8, 0.5, 0.5, 0.4);
}
