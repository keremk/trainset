import { garland, wreath, present, candyCane, lightString, star } from './winter.js';
// Small things that stand along the streets. Each one is drawn at 0, 0, 0.
export function lampPost(kit, b, F) {
  const { blackIron } = kit.finish, c = 0x20262b;
  b.cyl(c, [0, 0.2, 0], 0.17, 0.4, 'y', blackIron, 10, 0.12);
  b.cyl(c, [0, 1.9, 0], 0.065, 3.4, 'y', blackIron, 10, 0.045);
  b.ring(c, [0, 3.0, 0], 0.1, 0.03, 'y', blackIron);
  b.cyl(0xffffff, [0, 3.78, 0], 0.14, 0.38, 'y', F.lantern, 6, 0.2);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * kit.TAU; b.rod(c, [Math.cos(a) * 0.14, 3.59, Math.sin(a) * 0.14], [Math.cos(a) * 0.21, 3.98, Math.sin(a) * 0.21], 0.014, blackIron, 4); }
  b.cyl(c, [0, 4.06, 0], 0.26, 0.16, 'y', blackIron, 6, 0.05);
  b.ball(0xf4f7fb, [0, 4.1, 0], [0.24, 0.1, 0.24], F.snow);
  wreath(kit, b, F, [0, 2.75, 0.1], 0.22);
}
export function bench(kit, b, F) {
  const { boards, blackIron } = kit.finish;
  for (let i = 0; i < 3; i++) b.box(0x9a6b41, [0, 0.46, -0.16 + i * 0.16], [1.7, 0.05, 0.13], boards);
  for (let i = 0; i < 2; i++) b.box(0x9a6b41, [0, 0.68 + i * 0.18, -0.27 - i * 0.03], [1.7, 0.13, 0.05], boards);
  for (const s of [-0.7, 0.7]) { b.box(0x24282c, [s, 0.23, 0], [0.06, 0.46, 0.4], blackIron); b.box(0x24282c, [s, 0.62, -0.31], [0.06, 0.6, 0.05], blackIron); }
  b.ball(0xf4f7fb, [0.45, 0.5, -0.02], [0.38, 0.07, 0.2], F.snow);
}
export function snowman(kit, b, F) {
  const satin = F.coal, matte = F.coal, snow = 0xf4f7fb;
  b.ball(snow, [0, 0.42, 0], [0.55, 0.5, 0.55], F.snow); b.ball(snow, [0, 1.12, 0], [0.4, 0.38, 0.4], F.snow); b.ball(snow, [0, 1.63, 0], [0.27, 0.27, 0.27], F.snow);
  b.cyl(0xe07a24, [0, 1.62, 0.36], 0.045, 0.28, 'z', satin, 7, 0.006);
  for (const s of [-1, 1]) { b.stone(0x15171a, [s * 0.1, 1.7, 0.24], [0.03, 0.035, 0.02], satin); b.rod(0x5a4030, [s * 0.34, 1.2, 0], [s * 0.85, 1.55, 0.1], 0.02, matte, 4); b.rod(0x5a4030, [s * 0.7, 1.44, 0.07], [s * 0.82, 1.35, 0.2], 0.013, matte, 4); }
  for (let i = 0; i < 3; i++) b.stone(0x15171a, [0, 0.95 + i * 0.15, 0.385 - Math.abs(i - 1) * 0.02], [0.03, 0.03, 0.02], satin);
  for (let i = 0; i < 5; i++) b.stone(0x15171a, [(i - 2) * 0.045, 1.52 + Math.abs(i - 2) * 0.012, 0.245], [0.014, 0.014, 0.012], satin);
  b.ring(0xc4302b, [0, 1.41, 0], 0.24, 0.06, 'y', matte); b.box(0xc4302b, [0.14, 1.2, 0.37], [0.12, 0.4, 0.05], matte, [-0.1, 0.1, 0.06]);
  b.cyl(0x1d1f22, [0, 1.86, 0], 0.33, 0.03, 'y', satin, 16); b.cyl(0x1d1f22, [0, 2.05, 0], 0.2, 0.36, 'y', satin, 16); b.ring(0xc4302b, [0, 1.92, 0], 0.2, 0.025, 'y', satin);
}
export function lavvu(kit, b, F, cloth = 0xb7a88c) {
  const { matte, boards } = kit.finish, { TAU } = kit, n = 14, h = 4.3, R = 2.7;
  const ring = (y, r, x = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU + 0.11, k = 1 - (i % 2) * 0.035; return [Math.cos(a) * r * k + x, y, Math.sin(a) * r * k]; });
  b.add(kit.loft([ring(0, R), ring(h * 0.45, R * 0.56), ring(h * 0.9, R * 0.16)], 0xffffff), cloth, [0, 0, 0], [1, 1, 1], matte);
  b.add(kit.loft([ring(0.02, R + 0.03), ring(0.5, R * 0.9 + 0.03)], 0xffffff), 0x9c3027, [0, 0, 0], [1, 1, 1], matte);
  b.add(kit.loft([ring(0.52, R * 0.9 + 0.03), ring(0.66, R * 0.865 + 0.03)], 0xffffff), 0xe0b64a, [0, 0, 0], [1, 1, 1], matte);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; b.rod(0x7a5c3f, [Math.cos(a) * R * 0.22, h * 0.86, Math.sin(a) * R * 0.22], [-Math.cos(a) * 0.45, h + 0.95 + (i % 3) * 0.12, -Math.sin(a) * 0.45], 0.035, boards, 5); }
  b.add(new kit.T.ConeGeometry(0.62, 1.75, 3), 0xffffff, [0, 0.9, R * 0.79], [1, 1, 0.3], F.lantern, [-0.5, 0, 0]);
  for (const s of [-1, 1]) b.rod(0x9c3027, [s * 0.55, 0.05, R + 0.05], [0, 1.95, R * 0.58], 0.05, matte, 5);
  for (let i = 0; i < 9; i++) { const a = 2.4 + i * 0.52; b.ball(0xf4f7fb, [Math.cos(a) * (R + 0.15), 0.05, Math.sin(a) * (R + 0.15)], [0.65, 0.28, 0.5], F.snow, [0, -a, 0]); }
}
export function campfire(kit, b, F) {
  const { stone, boards } = kit.finish, fire = kit.glow(0xff8a2e, 4.5, 2.2, { flicker: 0.7 });
  for (let i = 0; i < 11; i++) { const a = (i / 11) * kit.TAU; b.stone(0x55575b, [Math.cos(a) * 0.62, 0.12, Math.sin(a) * 0.62], [0.2, 0.17, 0.17], stone, [i, i, 0]); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26; b.rod(0x4a3424, [Math.cos(a) * 0.45, 0.1, Math.sin(a) * 0.45], [Math.cos(a) * -0.08, 0.6, Math.sin(a) * -0.08], 0.06, boards, 6); }
  // Three tongues of flame that lick up in turn
  for (let n = 0; n < 3; n++)
    b.move({ does: 'sway', at: [0, 0.2, 0], axis: n % 2 ? 'x' : 'z', angle: 0.22, seconds: 0.7 + n * 0.23, start: n / 3 }, () =>
      b.move({ does: 'bob', by: [0, 0.09, 0], seconds: 0.45 + n * 0.17, start: n / 3 }, () => {
        for (let i = n; i < 9; i += 3) { const a = i * 2.4, q = 0.24 * (1 - i / 11); b.cyl(0xffffff, [Math.cos(a) * q, 0.42 + i * 0.055, Math.sin(a) * q], 0.12 - i * 0.006, 0.5, 'y', fire, 5, 0.01); }
      }),
    );
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5; b.rod(0x8a6444, [Math.cos(a) * 1.75 - Math.sin(a) * 0.65, 0.22, Math.sin(a) * 1.75 + Math.cos(a) * 0.65], [Math.cos(a) * 1.75 + Math.sin(a) * 0.65, 0.22, Math.sin(a) * 1.75 - Math.cos(a) * 0.65], 0.2, boards, 9); }
}
export function northPole(kit, b, F) {
  const { satin, boards, metal } = kit.finish;
  for (let i = 0; i < 12; i++) b.cyl(i % 2 ? 0xc4302b : 0xf4f1ea, [0, 0.8 + i * 0.36, 0], 0.17, 0.36, 'y', satin, 16);
  b.cyl(0xf4f7fb, [0, 0.32, 0], 0.95, 0.62, 'y', F.snow, 14, 0.4);
  b.ball(0xe0b64a, [0, 5.35, 0], [0.42, 0.42, 0.42], metal);
  b.box(0x7a4b2b, [0, 4.3, 0.24], [2.9, 0.7, 0.1], boards); kit.sign(b, 'NORTH POLE', [0, 4.3, 0.3], [2.7, 0.52], { ink: '#fff3d0', back: '#7a4b2b' });
  [['ROVANIEMI', 0.35, 3.45, '#1f5a46'], ['REINDEER', -0.3, 2.9, '#9c2b22'], ['HOT SPRINGS', 0.25, 2.35, '#1f6f86']].forEach(([t, x, y, c]) => { b.box(c, [x, y, 0.22], [2.0, 0.42, 0.07], boards); kit.sign(b, t, [x, y, 0.265], [1.8, 0.32], { ink: '#ffffff', back: c }); });
}
// A wooden gate over a road, w metres between the posts
export function gate(kit, b, F, text, w = 8, h = 4.9) {
  const { boards } = kit.finish, wood = 0x6e4529;
  for (const s of [-1, 1]) {
    b.cyl(wood, [(s * w) / 2, h / 2, 0], 0.2, h, 'y', boards, 10);
    b.ball(0xf4f7fb, [(s * w) / 2, h + 0.52, 0], [0.3, 0.14, 0.3], F.snow);
    b.rod(wood, [(s * w) / 2, h - 1.3, 0], [s * (w / 2 - 1.3), h - 0.1, 0], 0.09, boards, 6);
    candyCane(kit, b, [s * (w / 2 + 0.75), 0, 0.25], 2.4, 0.1, -s);
    b.cyl(0xffffff, [s * (w / 2 - 0.05), 2.9, 0.33], 0.1, 0.28, 'y', F.lantern, 6);
  }
  b.rod(wood, [-w / 2 - 0.5, h, 0], [w / 2 + 0.5, h, 0], 0.17, boards, 10);
  b.box(0x3a2217, [0, h + 0.62, 0], [w * 0.8, 0.95, 0.16], boards);
  b.box(0xf4f7fb, [0, h + 1.17, 0], [w * 0.82, 0.16, 0.34], F.snow);
  kit.sign(b, text, [0, h + 0.62, 0.09], [w * 0.76, 0.76], { ink: '#ffe6a3', back: '#3a2217' });
  kit.sign(b, text, [0, h + 0.62, -0.09], [w * 0.76, 0.76], { ink: '#ffe6a3', back: '#3a2217', turn: kit.PI });
  for (let i = 0; i < 2; i++) garland(kit, b, F, [-w / 2 + (i * w) / 2, h - 0.12, 0.2], [(i * w) / 2, h - 0.12, 0.2], { sag: 0.4, thick: 0.11 });
  star(kit, b, [0, h + 1.62, 0.05], 0.42, F.lights);
}
export function gifts(kit, b, F) {
  [[0, 0, 0.8, 0], [0.75, 0.2, 0.6, 1], [-0.65, 0.25, 0.55, 2], [0.2, 0.75, 0.5, 3], [-0.35, -0.6, 0.6, 4]].forEach(([x, z, s, k]) => present(kit, b, [x, 0, z], [s, s * 0.8, s * 0.9], k, x * 2));
  present(kit, b, [0.05, 0.64, 0.02], [0.5, 0.42, 0.5], 5, 0.5); present(kit, b, [0.72, 0.48, 0.2], [0.36, 0.3, 0.36], 3, 1);
}
export function litTree(kit, b, F) {
  b.cyl(0x7a4b2b, [0, 0.25, 0], 0.3, 0.5, 'y', kit.finish.boards, 10, 0.36);
  for (let t = 0; t < 6; t++) for (let i = 0; i < 9 - t; i++) {
    const a = ((i + t * 0.5) / (9 - t)) * kit.TAU, q = 0.92 * (1 - t / 6.6), y = 0.72 + t * 0.34, at = (k, d) => [Math.cos(a) * q * k, y + d, Math.sin(a) * q * k];
    b.rod(t % 2 ? 0x2c5638 : 0x35653f, at(0, 0.16), at(0.9, -0.06), 0.13 * (1 - t / 9), F.needles, 5);
    b.stone(0xf4f7fb, at(0.7, 0.1), [0.14, 0.05, 0.14], F.snow, [0, a, 0]);
    b.stone(0xffffff, at(1.0, -0.06), [0.045, 0.045, 0.045], (i + t) % 3 ? F.lights : F.red);
  }
  b.cyl(0x2c5638, [0, 2.75, 0], 0.11, 0.45, 'y', F.needles, 7, 0.02);
}
export function sledge(kit, b) {
  const { boards, satin } = kit.finish;
  for (const s of [-0.18, 0.18]) { b.rod(0xb3261f, [s, 0.05, -0.5], [s, 0.05, 0.42], 0.022, satin, 5); b.rod(0xb3261f, [s, 0.05, 0.42], [s, 0.25, 0.56], 0.022, satin, 5); for (const z of [-0.35, 0.25]) b.rod(0xb3261f, [s, 0.05, z], [s, 0.2, z], 0.018, satin, 4); }
  for (let i = 0; i < 5; i++) b.box(0xb58556, [0, 0.21, -0.44 + i * 0.2], [0.46, 0.03, 0.15], boards);
}
export function goal(kit, b) {
  const { satin, matte } = kit.finish, red = 0xc4302b;
  for (const s of [-0.92, 0.92]) { b.rod(red, [s, 0, 0], [s, 1.22, 0], 0.04, satin, 7); b.rod(red, [s, 1.22, 0], [s, 0.05, -0.9], 0.025, satin, 6); }
  b.rod(red, [-0.92, 1.22, 0], [0.92, 1.22, 0], 0.04, satin, 7); b.rod(red, [-0.92, 0.05, -0.9], [0.92, 0.05, -0.9], 0.025, satin, 6);
  for (let i = 1; i < 12; i++) b.rod(0xe9edf0, [-0.92 + i * 0.153, 1.2, -0.02], [-0.92 + i * 0.153, 0.05, -0.88], 0.007, matte, 3);
  for (let i = 1; i < 8; i++) b.rod(0xe9edf0, [-0.92, 1.22 - i * 0.146, -i * 0.112], [0.92, 1.22 - i * 0.146, -i * 0.112], 0.007, matte, 3);
}
// Poles with strings of lights between them; the spots are [x, y, z] of the ground
export function lightLine(kit, b, F, spots, { h = 5, closed = false, mixed = false, sag = 0.7, gap = 0.6 } = {}) {
  for (const [x, y, z] of spots) { b.cyl(0x5f4230, [x, y + h / 2, z], 0.075, h, 'y', kit.finish.boards, 8, 0.055); b.ball(0xf4f7fb, [x, y + h + 0.03, z], [0.13, 0.07, 0.13], F.snow); b.ball(0xf4f7fb, [x, y + 0.05, z], [0.4, 0.16, 0.4], F.snow); }
  for (let i = 0; i < spots.length - (closed ? 0 : 1); i++) { const p = spots[i], q = spots[(i + 1) % spots.length]; lightString(kit, b, F, [p[0], p[1] + h - 0.08, p[2]], [q[0], q[1] + h - 0.08, q[2]], { sag, gap, mixed }); }
}
