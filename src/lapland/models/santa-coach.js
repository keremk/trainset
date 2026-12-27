import { winter, garland, wreath, lightString } from '../shared/winter.js';
export const info = { kind: 'wagon', type: 'coach', name: 'Santa Express coach', about: 'Red and cream coach with open platforms and lit windows', color: 0xa31d1a, paints: [{ name: 'Upper panels', color: 0xf0e4c8 }, { name: 'Gold', color: 0xd9a63a }], length: 12.6, pivots: 7.6, axles: 4, axleSpan: 1.9, wheel: 0.44 };
export default function (kit) {
  const b = kit.batch('Santa Express coach'), F = winter(kit), { paint, metal, blackIron, steel, glass, satin, boards } = kit.finish, { PI } = kit;
  const red = 0xa31d1a, cream = 0xf0e4c8, gold = 0xd9a63a, L = 9.6, W = 1.38;
  b.box(0x1d1e20, [0, 0.92, 0], [11.8, 0.28, 2.0], blackIron);
  b.box(0x5c3d29, [0, 1.1, 0], [11.8, 0.1, 2.7], boards);
  for (const s of [-1, 1]) {
    b.box(red, [0, 1.62, s * W], [L, 0.95, 0.08], paint);
    b.box(cream, [0, 3.2, s * W], [L, 0.26, 0.08], paint);
    b.box(0xffffff, [0, 2.6, s * (W - 0.02)], [L - 0.1, 1.0, 0.04], glass);
    for (let i = 0; i <= 8; i++) b.box(cream, [(i / 8 - 0.5) * (L - 0.16), 2.6, s * W], [0.26, 1.02, 0.09], paint);
    for (let i = 0; i < 8; i++) { const x = ((i + 0.5) / 8 - 0.5) * (L - 0.16); b.box(gold, [x, 2.1, s * (W + 0.035)], [0.94, 0.035, 0.03], metal); b.box(gold, [x, 3.08, s * (W + 0.035)], [0.94, 0.035, 0.03], metal); b.box(red, [x + 0.34, 2.75, s * (W - 0.09)], [0.24, 0.7, 0.03], satin); b.box(red, [x - 0.34, 2.75, s * (W - 0.09)], [0.24, 0.7, 0.03], satin); }
    for (const y of [1.2, 2.06]) b.box(gold, [0, y, s * (W + 0.045)], [L, 0.035, 0.02], metal);
    kit.sign(b, 'JOULUPUKIN JUNA', [0, 1.63, s * (W + 0.05)], [4.0, 0.42], { ink: '#f0c865', back: 'none', turn: s > 0 ? 0 : PI });
    for (let i = 0; i < 4; i++) garland(kit, b, F, [-5.6 + i * 2.8, 3.46, s * 1.56], [-2.8 + i * 2.8, 3.46, s * 1.56], { sag: 0.12, thick: 0.07 });
    // End walls, doors, railings
    b.box(red, [(s * L) / 2, 1.62, 0], [0.08, 0.95, 2.76], paint);
    b.box(cream, [(s * L) / 2, 2.75, 0], [0.08, 1.35, 2.76], paint);
    b.box(red, [s * (L / 2 + 0.04), 2.15, 0], [0.06, 2.0, 0.82], paint);
    b.box(0xffffff, [s * (L / 2 + 0.07), 2.6, 0], [0.04, 0.8, 0.52], glass);
    for (const z of [-0.85, 0.85]) b.box(0xffffff, [s * (L / 2 + 0.05), 2.65, z], [0.04, 0.8, 0.5], glass);
    const x = s * 5.82;
    for (let i = 0; i <= 14; i++) if (Math.abs(i - 7) > 1) b.rod(0x1f3d2c, [x, 1.15, (i / 14 - 0.5) * 2.5], [x, 2.05, (i / 14 - 0.5) * 2.5], 0.016, satin, 4);
    for (const z of [-1, 1]) { b.rod(gold, [x, 2.06, z * 0.3], [x, 2.06, z * 1.3], 0.032, metal, 6); b.rod(gold, [x, 1.15, z * 1.28], [x, 3.4, z * 1.28], 0.035, metal, 6); b.rod(gold, [s * 4.95, 2.06, z * 1.3], [x, 2.06, z * 1.3], 0.028, metal, 5); for (const y of [0.55, 0.85]) b.box(0x2a2724, [s * 5.35, y, z * 1.2], [0.7, 0.05, 0.3], blackIron); }
    for (const z of [-0.87, 0.87]) { b.cyl(0x1d1e20, [s * 6.05, 1.02, z], 0.08, 0.32, 'x', blackIron, 10); b.cyl(0x6f7478, [s * 6.23, 1.02, z], 0.2, 0.06, 'x', steel, 18); }
    b.cyl(0xffffff, [s * 5.4, 3.22, 0], 0.09, 0.2, 'y', F.lantern, 8);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * kit.TAU; b.stone(i % 2 ? 0x2f5a37 : 0x23482b, [s * (L / 2 + 0.12), 1.7 + Math.cos(a) * 0.2, Math.sin(a) * 0.2], [0.06, 0.07, 0.07], F.needles, [i, 0, i]); }
  }
  // Curved roof with snow and stove pipes
  const arch = (x, half, up, lift) => Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * PI; return [x, 3.32 + lift + Math.cos(a) * up, Math.sin(a) * half]; }).concat([[x, 3.28 + lift, half * 0.9], [x, 3.28 + lift, -half * 0.9]]);
  b.add(kit.loft([arch(-6.05, 1.55, 0.42, 0), arch(6.05, 1.55, 0.42, 0)], 0xffffff), 0x3a3e44, [0, 0, 0], [1, 1, 1], satin);
  b.add(kit.loft([arch(-5.95, 1.2, 0.3, 0.17), arch(-5.8, 1.38, 0.42, 0.13), arch(5.8, 1.38, 0.42, 0.13), arch(5.95, 1.2, 0.3, 0.17)], 0xffffff), 0xf4f7fb, [0, 0, 0], [1, 1, 1], F.snow);
  for (const x of [-2.6, 2.6]) { b.cyl(0x26282a, [x, 4.05, 0.4], 0.09, 0.5, 'y', blackIron, 10); b.cyl(0x26282a, [x, 4.32, 0.4], 0.17, 0.09, 'y', blackIron, 10, 0.04); }
  // Tables, lamps and travellers behind the glass
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    const x = ((i + 0.5) / 8 - 0.5) * (L - 0.16);
    b.box(0x5c1a22, [x - 0.35, 1.9, s * 0.75], [0.3, 1.0, 0.95], satin);
    if (i % 3 !== 2) { b.ball([0x34506b, 0x3f6b52, 0xb98a3a, 0x9c2b22][(i + (s > 0 ? 1 : 0)) % 4], [x - 0.08, 2.2, s * 0.85], [0.2, 0.32, 0.2], satin); b.ball(0xe3b394, [x - 0.05, 2.62, s * 0.85], [0.11, 0.13, 0.11], satin); b.ball([0xf1ece0, 0xb3261f][i % 2], [x - 0.05, 2.71, s * 0.85], [0.12, 0.09, 0.12], satin); }
  }
  b.box(0xffffff, [0, 3.26, 0], [8.8, 0.05, 0.2], F.lantern);
}
