import { winter, logBox, icicles, garland, wreath, lightString } from './winter.js';
import { joined } from './joined.js';
// A log chalet with a loft, a porch and the things that people leave outside.
export function cabin(kit, { w = 8.4, d = 7, h = 2.9, log = 0x8a5c39, trim = 0x9c2b22, roof = 0x43474f, rise = 3.4, door = 0x2f5a3c, name = null, seed = 1, balcony = true, extra = null }) {
  const b = joined(kit, 'Chalet'), F = winter(kit), { boards, stone, satin, matte, blackIron, brick } = kit.finish, { PI } = kit;
  const base = 0.75, top = base + h, cream = 0xf1ece0;
  b.box(0x7f8287, [0, base / 2, 0.8], [w + 0.6, base, d + 2.1], stone);
  logBox(kit, b, F, { y: base, w, h, d, color: log });
  kit.gableRoof(b, { at: [0, top, 0.45], width: d + 1.1, depth: w, rise, over: 0.85, gableOver: 0.5, turn: PI / 2, color: roof, skin: F.shingle, gable: log, gableSkin: boards, snow: 0.3 });
  const f = d / 2 + 0.17, gf = d / 2 + 1.02;
  // Gable end with a loft balcony
  for (const x of [-0.75, 0.75]) kit.window(b, [x, top + 1.15, gf + 0.02], [1.0, 1.35], { panes: [2, 3], frame: trim, curtains: true });
  if (balcony) {
    b.box(0x6a4630, [0, top + 0.02, gf + 0.5], [w * 0.66, 0.14, 1.05], boards);
    for (let i = 0; i <= 14; i++) b.box(i % 2 ? trim : 0x8d5e39, [(i / 14 - 0.5) * w * 0.64, top + 0.5, gf + 0.98], [0.11, 0.85, 0.05], boards);
    b.box(0x6a4630, [0, top + 0.96, gf + 0.98], [w * 0.68, 0.09, 0.13], boards);
    b.box(0xf4f7fb, [0, top + 1.05, gf + 0.98], [w * 0.66, 0.1, 0.16], F.snow);
    for (const s of [-1, 1]) b.rod(0x5c3d29, [s * w * 0.31, base, gf + 0.92], [s * w * 0.31, top, gf + 0.92], 0.1, boards, 7);
    garland(kit, b, F, [-w * 0.32, top + 0.8, gf + 1.06], [0, top + 0.8, gf + 1.06], { sag: 0.16 });
    garland(kit, b, F, [0, top + 0.8, gf + 1.06], [w * 0.32, top + 0.8, gf + 1.06], { sag: 0.16 });
  }
  // Door, windows, porch steps
  kit.door(b, [w * 0.2, base, f], [1.15, 2.2], { color: door, frame: cream, glazed: true });
  wreath(kit, b, F, [w * 0.2, base + 1.7, f + 0.14], 0.25);
  kit.window(b, [-w * 0.2, base + 1.55, f], [2.0, 1.4], { panes: [3, 2], frame: trim, curtains: true, sill: true, shutters: trim });
  for (const s of [-1, 1]) for (const z of [-d * 0.24, d * 0.2]) kit.window(b, [s * (w / 2 + 0.17), base + 1.55, z], [1.15, 1.3], { turn: (s * PI) / 2, panes: [2, 2], frame: trim, curtains: true, sill: true });
  kit.window(b, [0, base + 1.55, -f], [1.5, 1.3], { turn: PI, panes: [2, 2], frame: trim, curtains: true, sill: true });
  for (let i = 0; i < 3; i++) b.box(0x85888d, [w * 0.2, 0.62 - i * 0.24, d / 2 + 2.0 + i * 0.32], [1.9, 0.24, 0.4], stone);
  // Light along the eaves and up the gable
  const ex = w / 2 + 0.72, ey = top - 0.42, ez = d / 2 + 1.6;
  for (const s of [-1, 1]) {
    lightString(kit, b, F, [s * ex, ey, ez], [0, top + rise - 0.05, ez], { sag: 0.05, gap: 0.42 });
    lightString(kit, b, F, [s * ex, ey, ez], [s * ex, ey, -d / 2 - 0.5], { sag: 0.0, gap: 0.5 });
    icicles(kit, b, [s * (ex + 0.05), ey, ez], [s * (ex + 0.05), ey, -d / 2 - 0.6], 26, seed + s, 0.5);
  }
  // Chimney of field stones
  kit.wall(b, 0x86817a, [-w * 0.24, top + rise * 0.72, -d * 0.18], [0.95, rise * 1.1, 0.95], seed % 2 ? brick : stone);
  b.box(0x9a9da1, [-w * 0.24, top + rise * 1.28, -d * 0.18], [1.15, 0.12, 1.15], stone);
  b.box(0x17181a, [-w * 0.24, top + rise * 1.28 + 0.07, -d * 0.18], [0.62, 0.05, 0.62], matte);
  kit.smoke([-w * 0.24, top + rise * 1.28 + 0.15, -d * 0.18]);
  // Woodpile, skis, sledge, lantern
  const r = kit.random(seed + 20);
  for (let i = 0; i < 34; i++) b.cyl(kit.blend(0xb58a5a, 0x7a5636, r()), [-w / 2 - 0.62, 0.14 + Math.floor(i / 9) * 0.23, -1.9 + (i % 9) * 0.25 + (Math.floor(i / 9) % 2) * 0.12], 0.12, 0.72, 'x', matte, 8);
  b.box(0xf4f7fb, [-w / 2 - 0.62, 1.05, -0.95], [0.85, 0.14, 2.5], F.snow);
  for (const [x, c] of [[0, 0xb3261f], [0.16, 0xb3261f], [0.42, 0x2f5a8a], [0.58, 0x2f5a8a]]) b.box(c, [w / 2 - 0.55 + x * 0.6, base + 1.0, d / 2 + 0.42], [0.075, 1.95, 0.03], satin, [-0.13, 0, 0.02]);
  for (const s of [-0.2, 0.2]) b.rod(0xb3261f, [w * 0.42 + s, 0.8, d / 2 + 0.75], [w * 0.42 + s, 0.8, d / 2 + 1.55], 0.025, satin, 5);
  for (let i = 0; i < 4; i++) b.box(0xb58556, [w * 0.42, 0.98, d / 2 + 0.85 + i * 0.18], [0.46, 0.04, 0.12], boards);
  for (const x of [w * 0.2 - 0.95, w * 0.2 + 0.95]) { b.cyl(0x24211e, [x, base + 2.3, f + 0.18], 0.11, 0.07, 'y', blackIron, 6, 0.03); b.cyl(0xffffff, [x, base + 2.15, f + 0.18], 0.065, 0.2, 'y', F.lantern, 6); }
  for (const s of [-1, 1]) { b.cyl(0x7b4a34, [w * 0.2 + s * 0.95, base + 0.2, f + 0.5], 0.17, 0.4, 'y', matte, 10, 0.21); for (let k = 0; k < 4; k++) b.cyl(k % 2 ? 0x2c5638 : 0x36653f, [w * 0.2 + s * 0.95, base + 0.55 + k * 0.24, f + 0.5], 0.3 - k * 0.06, 0.34, 'y', F.needles, 9, 0.02); for (let k = 0; k < 9; k++) b.stone(0xffffff, [w * 0.2 + s * 0.95 + Math.cos(k * 2.4) * (0.27 - k * 0.02), base + 0.5 + k * 0.09, f + 0.5 + Math.sin(k * 2.4) * (0.27 - k * 0.02)], [0.03, 0.03, 0.03], F.lights); }
  const [sy, sz] = balcony ? [top - 0.32, gf + 1.12] : [top + 0.12, gf + 0.08];
  if (name) { b.round(0x3c2417, [0, sy, sz], [3.6, 0.52, 0.08], 0.03, boards); kit.sign(b, name, [0, sy, sz + 0.05], [3.3, 0.42], { ink: '#ffe6a3', back: '#3c2417' }); }
  if (extra) extra(b, F, { w, d, h, base, top, rise, f, gf });
  return b;
}
