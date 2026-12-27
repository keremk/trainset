import { winter, icicles, garland, wreath, lightString, present, candyCane, star } from '../shared/winter.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'work', name: "Santa's workshop", about: 'Red toy factory with a clock tower, loading doors and a gift chute', color: 0x9a2a21, paints: [{ name: 'Trim', color: 0xf3ede0 }, { name: 'Doors', color: 0x2f5a3c }] };
export default function (kit) {
  const b = joined(kit, 'Workshop'), F = winter(kit), { boards, stone, satin, metal, brick, matte, blackIron, enamel } = kit.finish, { PI, TAU } = kit;
  const red = 0x9a2a21, white = 0xf3ede0, green = 0x2f5a3c, gold = 0xd9a63a, roof = 0x3f434b, [w, h, d] = [21, 5.6, 9.4];
  kit.wall(b, 0x84878c, [0, 0.35, 0], [w + 0.4, 0.7, d + 0.4], stone);
  kit.wall(b, red, [0, 0.7 + h / 2, 0], [w, h, d], boards);
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 42; i++) b.box(red, [(i / 42 - 0.5) * w, 0.7 + h / 2, (s * d) / 2], [0.07, h, 0.09], matte);
    for (const x of [-w / 2, -w / 6, w / 6, w / 2]) b.box(white, [x, 0.7 + h / 2, (s * d) / 2], [0.3, h, 0.3], satin);
    b.box(white, [0, 3.75, (s * d) / 2 + 0.05], [w + 0.2, 0.2, 0.2], satin);
    b.box(white, [0, 6.2, (s * d) / 2 + 0.05], [w + 0.2, 0.26, 0.2], satin);
    const t = s > 0 ? 0 : PI;
    for (const x of [-9, -6.8, -4.9, 4.9, 6.8, 9]) kit.window(b, [x, 5.0, s * (d / 2 + 0.06)], [1.15, 1.5], { turn: t, panes: [2, 3], frame: white, curtains: true, sill: true });
    for (const x of [-1.9, 0, 1.9]) kit.window(b, [x, 5.0, s * (d / 2 + 0.06)], [1.15, 1.5], { turn: t, panes: [2, 3], frame: white, curtains: true });
    icicles(kit, b, [-w / 2 - 0.5, 6.25, s * (d / 2 + 0.68)], [w / 2 + 0.5, 6.25, s * (d / 2 + 0.68)], 64, 3 + s, 0.55);
    for (let i = 0; i < 7; i++) garland(kit, b, F, [-w / 2 + i * 3, 3.72, s * (d / 2 + 0.22)], [-w / 2 + (i + 1) * 3, 3.72, s * (d / 2 + 0.22)], { sag: 0.24, thick: 0.1 });
    for (const x of [-9, -6.8]) kit.window(b, [x, 2.4, s * (d / 2 + 0.06)], [1.15, 1.5], { turn: t, panes: [2, 3], frame: white, curtains: true, sill: true });
  }
  kit.gableRoof(b, { at: [0, 0.7 + h, 0], width: w, depth: d, rise: 4.6, over: 0.7, gableOver: 0.6, color: roof, skin: F.shingle, gable: red, gableSkin: boards, snow: 0.26 });
  // Loading doors, dock and signs in front
  for (const x of [-3.4, 0.4, 4.2, 8]) {
    kit.door(b, [x, 0.7, d / 2 + 0.06], [2.5, 2.75], { double: true, color: green, frame: white });
    for (const s of [-0.63, 0.63]) { b.rod(white, [x + s - 0.5, 0.9, d / 2 + 0.17], [x + s + 0.5, 3.2, d / 2 + 0.17], 0.04, satin, 4); b.rod(white, [x + s + 0.5, 0.9, d / 2 + 0.17], [x + s - 0.5, 3.2, d / 2 + 0.17], 0.04, satin, 4); }
    b.cyl(0x24211e, [x + 1.9, 3.35, d / 2 + 0.4], 0.17, 0.08, 'y', blackIron, 8, 0.05);
    b.cyl(0xffffff, [x + 1.9, 3.17, d / 2 + 0.4], 0.09, 0.28, 'y', F.lantern, 8);
  }
  kit.wall(b, 0x7d5233, [2.2, 0.5, d / 2 + 1.35], [15.6, 0.3, 2.5], boards);
  for (let i = 0; i < 9; i++) for (const z of [0.4, 2.4]) b.box(0x5c3d29, [-5.2 + i * 1.85, 0.2, d / 2 + z], [0.2, 0.5, 0.2], boards);
  b.round(0x2b1a12, [2.3, 6.85, d / 2 + 0.75], [9.4, 1.05, 0.14], 0.05, boards);
  for (const x of [-1.6, 6.2]) b.rod(0x24211e, [x, 7.3, d / 2 + 0.7], [x, 8.1, d / 2 - 0.9], 0.03, blackIron, 5);
  kit.sign(b, "SANTA'S WORKSHOP", [2.3, 6.85, d / 2 + 0.84], [8.9, 0.8], { ink: '#ffe6a3', back: '#7e1d17' });
  for (let i = 0; i <= 18; i++) for (const y of [6.36, 7.34]) b.stone(0xffffff, [-2.4 + i * 0.522, y, d / 2 + 0.86], [0.06, 0.06, 0.06], F.lights);
  // Dormers
  for (const x of [-7.2, 7.2]) {
    kit.wall(b, red, [x, 7.9, 2.9], [2.1, 2.1, 2.6], boards);
    kit.window(b, [x, 7.95, 4.25], [1.1, 1.2], { panes: [2, 2], frame: white, curtains: true });
    kit.gableRoof(b, { at: [x, 8.95, 2.4], width: 3.6, depth: 2.1, rise: 1.1, over: 0.28, turn: PI / 2, color: roof, gable: red, snow: 0.18 });
    star(kit, b, [x, 9.4, 4.45], 0.28, F.lights);
  }
  // Clock tower
  const ty = 9.4;
  kit.wall(b, red, [0, ty + 1.7, 0], [3.5, 5, 3.5], boards);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(white, [x * 1.75, ty + 1.7, z * 1.75], [0.26, 5, 0.26], satin);
  for (const y of [ty + 1.6, ty + 4.2]) b.box(white, [0, y, 0], [3.8, 0.2, 3.8], satin);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2, s = Math.sin(a), c = Math.cos(a), ax = i % 2 ? 'x' : 'z';
    b.cyl(gold, [s * 1.8, ty + 2.9, c * 1.8], 1.08, 0.12, ax, metal, 32);
    b.cyl(0xffffff, [s * 1.84, ty + 2.9, c * 1.84], 0.95, 0.12, ax, F.lantern, 32);
    for (let k = 0; k < 12; k++) { const q = (k * PI) / 6, u = Math.sin(q) * 0.78; b.stone(0x6b1712, [s * 1.92 + c * u, ty + 2.9 + Math.cos(q) * 0.78, c * 1.92 - s * u], [0.07, 0.07, 0.07], satin); }
    b.rod(0x26201c, [s * 1.94, ty + 2.9, c * 1.94], [s * 1.94 - c * 0.12, ty + 3.6, c * 1.94 + s * 0.12], 0.04, satin, 4);
    b.rod(0x26201c, [s * 1.94, ty + 2.9, c * 1.94], [s * 1.94, ty + 3.4, c * 1.94], 0.05, satin, 4);
  }
  kit.hipRoof(b, { at: [0, ty + 4.3, 0], width: 3.6, depth: 3.6, rise: 2.6, over: 0.45, color: 0x2f5a3c, skin: F.shingle, snow: 0.18 });
  b.cyl(gold, [0, ty + 7.6, 0], 0.05, 1.8, 'y', metal, 6);
  b.ball(gold, [0, ty + 7.3, 0], [0.16, 0.16, 0.16], metal);
  // Reindeer weather vane
  b.rod(gold, [-0.55, ty + 8.55, 0], [0.45, ty + 8.6, 0], 0.11, metal, 8);
  b.rod(gold, [0.42, ty + 8.65, 0], [0.75, ty + 9.0, 0], 0.07, metal, 6);
  b.rod(gold, [0.72, ty + 9.0, 0], [0.98, ty + 8.93, 0], 0.06, metal, 6);
  for (const [x, q] of [[-0.5, -0.3], [-0.38, 0.05], [0.32, 0.3], [0.4, 0.6]]) b.rod(gold, [x, ty + 8.5, 0], [x + q * 0.5, ty + 8.05, 0], 0.035, metal, 5);
  for (const s of [-0.1, 0.12]) { b.rod(gold, [0.68, ty + 9.05, s], [0.5, ty + 9.45, s * 1.6], 0.025, metal, 4); b.rod(gold, [0.6, ty + 9.22, s], [0.8, ty + 9.42, s * 1.5], 0.02, metal, 4); }
  // Chimneys, gift chute and pile, candy canes
  for (const x of [-8.6, 8.6]) { kit.wall(b, 0x7a4a3c, [x, 10, -1.6], [1.1, 3.6, 1.1], brick); b.box(0x8d8f94, [x, 11.85, -1.6], [1.35, 0.16, 1.35], stone); b.box(0x17181a, [x, 11.94, -1.6], [0.75, 0.05, 0.75], matte); kit.smoke([x, 12, -1.6]); }
  const chute = (t) => [w / 2 + 0.25 + t * 2.4, 5.0 - t * 3.6, 1.2 + t * 0.6];
  for (let i = 0; i < 12; i++) { const p = chute(i / 12), q = chute((i + 1) / 12); for (const s of [-0.55, 0.55]) { b.rod(green, [p[0], p[1] + 0.3, p[2] + s], [q[0], q[1] + 0.3, q[2] + s], 0.05, enamel, 5); } b.box(0xb9b4a8, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [0.32, 0.06, 1.05], metal, [0, 0, -0.98]); }
  for (const t of [0.35, 0.8]) for (const s of [-0.5, 0.5]) { const p = chute(t); b.rod(0x5c3d29, [p[0], 0, p[2] + s], [p[0], p[1], p[2] + s], 0.07, boards, 6); }
  for (const t of [0.2, 0.5, 0.78]) { const p = chute(t); present(kit, b, [p[0], p[1] + 0.1, p[2]], [0.5, 0.4, 0.5], Math.round(t * 10), t * 3); }
  const r = kit.random(8);
  for (let i = 0; i < 38; i++) { const lvl = i < 20 ? 0 : i < 32 ? 1 : 2, q = (2.1 - lvl * 0.7) * Math.sqrt(r()), a = r() * TAU, s = 0.45 + r() * 0.35; present(kit, b, [w / 2 + 3.9 + Math.cos(a) * q * 0.7, lvl * 0.5, 1.8 + Math.sin(a) * q], [s, s * 0.8, s], i, r() * 3); }
  for (let i = 0; i < 9; i++) { const s = 0.5 + r() * 0.3; present(kit, b, [-4.6 + i * 1.75, 0.65, d / 2 + 0.62 + r() * 0.3], [s, s * 0.9, s], i, r()); }
  for (const x of [-5.5, -1.5, 2.3, 6.1, 9.9]) candyCane(kit, b, [x, 0.6, d / 2 + 2.45], 2.3, 0.075, x > 2 ? -1 : 1);
  for (const s of [-1, 1]) { lightString(kit, b, F, [s * (w / 2 + 0.62), 6.35, d / 2 + 0.6], [s * (w / 2 + 0.62), 11, 0], { sag: 0.03, gap: 0.42 }); lightString(kit, b, F, [s * (w / 2 + 0.62), 11, 0], [s * (w / 2 + 0.62), 6.35, -d / 2 - 0.6], { sag: 0.03, gap: 0.42 }); }
  lightString(kit, b, F, [-w / 2 - 0.6, 6.33, d / 2 + 0.72], [w / 2 + 0.6, 6.33, d / 2 + 0.72], { sag: 0.0, gap: 0.45, mixed: true });
  for (const s of [-1, 1]) { b.cyl(white, [s * (w / 2 + 0.06), 8.1, 0], 1.0, 0.12, 'x', satin, 28); b.cyl(0xffffff, [s * (w / 2 + 0.1), 8.1, 0], 0.82, 0.1, 'x', kit.finish.glass, 28); for (let k = 0; k < 4; k++) b.rod(white, [s * (w / 2 + 0.17), 8.1 + Math.cos(k * PI / 4) * 0.85, Math.sin(k * PI / 4) * 0.85], [s * (w / 2 + 0.17), 8.1 - Math.cos(k * PI / 4) * 0.85, -Math.sin(k * PI / 4) * 0.85], 0.03, satin, 4); }
}
