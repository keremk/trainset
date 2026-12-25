import { winter, garland, icicles, lightString, star } from './winter.js';
import { folk } from './folk.js';
import { joined } from './joined.js';

export function stall(kit, { sign, goods, wood = 0x8d5e39, roof = 0x7d241e, cloth = 0xa3241d, coat = 0x35513f, seed = 1 }) {
  const b = joined(kit, 'Market stall'), F = winter(kit), { boards, matte, satin, blackIron, enamel, metal } = kit.finish;
  const w = 3.5, d = 2.3, h = 2.35, r = kit.random(seed), dark = kit.blend(wood, 0x2c1c12, 0.45);
  kit.wall(b, dark, [0, 0.1, 0], [w + 0.12, 0.2, d + 0.12], boards);
  kit.wall(b, wood, [0, 0.2 + h / 2, -d / 2 + 0.06], [w, h, 0.1], boards);
  for (const s of [-1, 1]) {
    kit.wall(b, wood, [s * (w / 2 - 0.05), 0.2 + h / 2, -0.1], [0.1, h, d - 0.2], boards);
    b.box(dark, [s * (w / 2 - 0.02), 0.2 + h / 2, d / 2 - 0.06], [0.16, h, 0.16], boards);
    b.box(dark, [s * (w / 2 - 0.02), 0.2 + h / 2, -d / 2 + 0.04], [0.16, h, 0.16], boards);
    b.rod(dark, [s * (w / 2 - 0.05), 1.95, d / 2 - 0.02], [s * (w / 2 - 0.55), 2.5, d / 2 - 0.02], 0.045, boards, 5);
  }
  // Counter with a cloth
  kit.wall(b, wood, [0, 0.65, d / 2 - 0.16], [w - 0.2, 0.92, 0.08], boards);
  b.round(0xb58556, [0, 1.14, d / 2 - 0.12], [w + 0.1, 0.07, 0.72], 0.02, boards);
  for (let i = 0; i < 12; i++) {
    const x = (i / 11 - 0.5) * (w - 0.25);
    b.cyl(i % 2 ? cloth : 0xf1ebdd, [x, 0.98, d / 2 + 0.24], 0.15, 0.03, 'z', satin, 14);
    b.box(i % 2 ? cloth : 0xf1ebdd, [x, 1.06, d / 2 + 0.24], [0.29, 0.14, 0.03], satin);
  }
  // Lit ceiling and shelves at the back
  b.box(0xffffff, [0, 2.5, 0.1], [w - 0.7, 0.05, 0.12], F.lantern);
  for (const y of [1.35, 1.85]) b.box(dark, [0, y, -d / 2 + 0.28], [w - 0.3, 0.05, 0.36], boards);
  kit.gableRoof(b, { at: [0, 0.2 + h, 0], width: d, depth: w, rise: 1.15, over: 0.32, gableOver: 0.45, turn: kit.PI / 2, color: roof, skin: F.shingle, gable: wood, gableSkin: boards, snow: 0.2 });
  // Sign, star, greens and lights
  b.round(0x3c2417, [0, 2.36, d / 2 + 0.1], [w - 0.5, 0.42, 0.07], 0.02, boards);
  kit.sign(b, sign, [0, 2.36, d / 2 + 0.145], [w - 0.75, 0.34], { ink: '#f8e2a6', back: '#3c2417' });
  star(kit, b, [0, 3.0, d / 2 + 0.16], 0.24, F.lights);
  const e = d / 2 + 0.42, ex = w / 2 + 0.26;
  garland(kit, b, F, [-ex, 2.42, e], [0, 3.62, e], { sag: 0.06, thick: 0.07 });
  garland(kit, b, F, [0, 3.62, e], [ex, 2.42, e], { sag: 0.06, thick: 0.07 });
  for (const s of [-1, 1]) {
    lightString(kit, b, F, [s * ex, 2.36, e], [s * ex, 2.36, -e], { sag: 0.05, gap: 0.42 });
    icicles(kit, b, [s * ex, 2.38, e], [s * ex, 2.38, -e], 12, seed + s, 0.24);
    // Lanterns on the front posts
    b.rod(0x24211e, [s * (w / 2), 2.1, d / 2 + 0.05], [s * (w / 2 + 0.2), 2.1, d / 2 + 0.25], 0.018, blackIron, 4);
    b.cyl(0x24211e, [s * (w / 2 + 0.2), 2.05, d / 2 + 0.25], 0.11, 0.07, 'y', blackIron, 6, 0.02);
    b.cyl(0xffffff, [s * (w / 2 + 0.2), 1.9, d / 2 + 0.25], 0.065, 0.21, 'y', F.lantern, 6);
    b.cyl(0x24211e, [s * (w / 2 + 0.2), 1.78, d / 2 + 0.25], 0.09, 0.03, 'y', blackIron, 6);
  }
  const top = 1.18, front = d / 2 - 0.12, row = (n, make) => { for (let i = 0; i < n; i++) make((i / (n - 1) - 0.5) * (w - 0.6), i); };

  if (goods === 'drinks') {
    for (const x of [-1.05, 0.1]) {
      b.cyl(0xb5683a, [x, top + 0.2, front], 0.27, 0.4, 'y', metal, 18, 0.29);
      b.cyl(0x5a1420, [x, top + 0.39, front], 0.26, 0.03, 'y', satin, 18);
      b.ring(0xcf8450, [x, top + 0.4, front], 0.28, 0.025, 'y', metal);
      b.rod(0xc9b28a, [x + 0.1, top + 0.3, front], [x + 0.3, top + 0.85, front - 0.1], 0.018, satin, 5);
    }
    for (let i = 0; i < 18; i++) b.cyl([0x9e231d, 0x2b5239, 0xe8dfca][i % 3], [0.75 + (i % 6) * 0.13, top + 0.06 + Math.floor(i / 12) * 0.11, front - 0.16 + (Math.floor(i / 6) % 2) * 0.16], 0.05, 0.1, 'y', enamel, 10);
    row(15, (x, i) => b.cyl([0x3a1f16, 0x24402c, 0x6a2a18][i % 3], [x, 1.53, -d / 2 + 0.28], 0.045, 0.3, 'y', kit.finish.enamel, 8, 0.03));
    row(9, (x, i) => b.ball(0xd07a22, [x, 1.94, -d / 2 + 0.28], [0.065, 0.065, 0.065], satin));
  } else if (goods === 'gingerbread') {
    row(9, (x, i) => {
      const y = 2.0 - (i % 2) * 0.16;
      b.rod(0xb3231d, [x, 2.5, d / 2 - 0.1], [x, y + 0.13, d / 2 - 0.1], 0.008, satin, 3);
      for (const s of [-1, 1]) b.ball(0x8a4b22, [x + s * 0.055, y + 0.04, d / 2 - 0.1], [0.085, 0.085, 0.022], matte);
      b.cyl(0x8a4b22, [x, y - 0.055, d / 2 - 0.1], 0.1, 0.04, 'z', matte, 3);
      b.ring([0xf6efe2, 0xd8332b][i % 2], [x, y + 0.02, d / 2 - 0.075], 0.075, 0.018, 'z', satin);
    });
    for (let t = 0; t < 4; t++) {
      const x = -1.15 + t * 0.77;
      b.box(0xd8cdb4, [x, top + 0.02, front], [0.66, 0.03, 0.5], satin);
      for (let i = 0; i < 12; i++) b.cyl([0x9a5a2a, 0xc98a45, 0x7a3f1d, 0xe9d2a0][(i + t) % 4], [x - 0.24 + (i % 4) * 0.16, top + 0.055, front - 0.16 + Math.floor(i / 4) * 0.16], 0.065, 0.04, 'y', matte, [5, 12, 6, 12][t]);
    }
    for (const y of [1.37, 1.87]) row(10, (x, i) => b.round([0xb3231d, 0xe9dcc0, 0x2f5a3c, 0xc99a3c][i % 4], [x, y + 0.12, -d / 2 + 0.28], [0.2, 0.22, 0.16], 0.02, satin));
  } else if (goods === 'toys') {
    row(6, (x, i) => {
      const c = [0xa8231d, 0x2b4f86, 0x2c5a3a][i % 3];
      b.cyl(0x22252b, [x, top + 0.09, front + 0.1], 0.045, 0.18, 'y', satin, 8);
      b.cyl(c, [x, top + 0.27, front + 0.1], 0.06, 0.2, 'y', enamel, 10);
      b.ball(0xe3b394, [x, top + 0.42, front + 0.1], [0.05, 0.055, 0.05], satin);
      b.cyl(0x22252b, [x, top + 0.52, front + 0.1], 0.052, 0.12, 'y', enamel, 10);
    });
    for (const [x, c] of [[-1.2, 0x9b6a3d], [-0.65, 0xd9b98a], [0.65, 0x6e4a2e], [1.2, 0xb58350]]) {
      b.ball(c, [x, top + 0.13, front - 0.18], [0.12, 0.14, 0.11], matte);
      b.ball(c, [x, top + 0.33, front - 0.17], [0.095, 0.09, 0.09], matte);
      for (const s of [-1, 1]) { b.stone(c, [x + s * 0.075, top + 0.41, front - 0.18], [0.035, 0.035, 0.03], matte); b.ball(c, [x + s * 0.11, top + 0.05, front - 0.09], [0.05, 0.05, 0.08], matte); }
    }
    row(5, (x, i) => { b.round([0xc1302a, 0x2f7a4a, 0xe0a83a, 0x35609e, 0xc1302a][i], [x, 1.47, -d / 2 + 0.28], [0.34, 0.14, 0.14], 0.03, enamel); for (const s of [-1, 1]) b.cyl(0x2a2522, [x + s * 0.1, 1.41, -d / 2 + 0.36], 0.05, 0.03, 'z', matte, 10); });
    row(8, (x, i) => b.ball([0xd8332b, 0x3e74b8, 0xe6b23f, 0xf0ece2][i % 4], [x, 1.97, -d / 2 + 0.28], [0.095, 0.095, 0.095], enamel));
  } else if (goods === 'knits') {
    row(8, (x, i) => {
      const c = [0xa8231d, 0xe8e0cf, 0x2b4f86, 0x3c6548][i % 4];
      b.round(c, [x, 2.05, d / 2 - 0.1], [0.15, 0.24, 0.05], 0.025, matte);
      b.ball(c, [x + 0.09, 2.02, d / 2 - 0.1], [0.035, 0.07, 0.025], matte);
      b.box(0xf3eee2, [x, 1.95, d / 2 - 0.09], [0.16, 0.05, 0.05], matte);
      b.rod(0x6b4a30, [x, 2.5, d / 2 - 0.1], [x, 2.17, d / 2 - 0.1], 0.006, matte, 3);
    });
    for (let s = 0; s < 5; s++) for (let i = 0; i < 4; i++) b.round([0x9c2b22, 0xd8cdb6, 0x34506b, 0x6b7a5a, 0xb98a3a, 0x7a3b52][(s * 2 + i) % 6], [-1.3 + s * 0.65, top + 0.05 + i * 0.085, front], [0.5, 0.08, 0.42], 0.03, matte);
    for (const y of [1.37, 1.87]) row(9, (x, i) => { b.ball([0xb3352a, 0xe6dcc6, 0x3c5d83, 0x557a58, 0xcf9a45][(i + (y > 1.5 ? 2 : 0)) % 5], [x, y + 0.1, -d / 2 + 0.28], [0.12, 0.09, 0.12], matte); });
  } else {
    for (let i = 0; i < 26; i++) {
      const x = (r() - 0.5) * (w - 0.5), z = front + (r() - 0.5) * 0.45, l = 0.1 + r() * 0.24;
      b.cyl([0xf4ead2, 0xa8231d, 0xe0c793, 0x2d5a3c][i % 4], [x, top + l / 2, z], 0.032 + r() * 0.02, l, 'y', satin, 9);
      b.stone(0xffffff, [x, top + l + 0.035, z], [0.014, 0.032, 0.014], F.lantern);
    }
    row(11, (x, i) => {
      const y = 2.02 + (i % 3) * 0.12;
      b.rod(0xd8c27a, [x, 2.5, d / 2 - 0.12], [x, y, d / 2 - 0.12], 0.006, metal, 3);
      b.ball([0xb3231d, 0xd9a93c, 0xe8e6e0, 0x2f6a45, 0x3a62a0][i % 5], [x, y - 0.06, d / 2 - 0.12], [0.075, 0.075, 0.075], enamel);
    });
    for (const y of [1.37, 1.87]) row(8, (x, i) => b.ball([0xd9a93c, 0xb3231d, 0xe8e6e0][i % 3], [x, y + 0.09, -d / 2 + 0.28], [0.085, 0.085, 0.085], enamel));
  }
  // The seller, and what stands beside the hut
  folk(kit, b, { at: [0.25, 0.2, 0.2], coat, hat: cloth, hatKind: seed % 2 ? 'beanie' : 'fur', scarf: 0xe6d9bd, handL: [0.26, 1.02, 0.3], handR: [-0.24, 1.04, 0.3] });
  b.cyl(0x7b5534, [-w / 2 - 0.42, 0.42, 0.35], 0.29, 0.84, 'y', boards, 14, 0.29);
  for (const y of [0.18, 0.62]) b.ring(0x3a3733, [-w / 2 - 0.42, y, 0.35], 0.295, 0.02, 'y', blackIron);
  b.ball(0xf3f6fa, [-w / 2 - 0.42, 0.85, 0.35], [0.3, 0.09, 0.3], F.snow);
  for (let i = 0; i < 3; i++) b.box(kit.blend(wood, 0xd0a878, 0.4), [w / 2 + 0.42, 0.18 + 0.36 * (i % 2), -0.5 + (i > 1 ? 0.62 : 0)], [0.56, 0.34, 0.5], boards, [0, 0.1 * i, 0]);
}
