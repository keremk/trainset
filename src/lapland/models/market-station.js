import { winter, logBox, icicles, garland, wreath, lightString } from '../shared/winter.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'station', name: 'Market station', about: 'Log station with a clock gable and a long canopy', color: 0x8a5c39, paints: [{ name: 'Doors and frames', color: 0x9c2b22 }] };
export default function (kit) {
  const b = joined(kit, 'Market station'), F = winter(kit), { boards, stone, matte, satin, metal, blackIron, brick } = kit.finish, { PI } = kit;
  const red = 0x9c2b22, white = 0xf1ece0, roof = 0x43474f;
  kit.wall(b, 0x83868b, [0, 0.3, 0], [19, 0.6, 8.2], stone);
  logBox(kit, b, F, { y: 0.6, w: 18, h: 3.5, d: 7.2 });
  // Middle bay with a second floor and the clock
  logBox(kit, b, F, { y: 4.1, w: 6.4, h: 2.5, d: 7.4, color: 0x7f5434 });
  kit.gableRoof(b, { at: [0, 4.1, 0], width: 18, depth: 7.2, rise: 2.7, over: 0.8, gableOver: 0.7, color: roof, skin: F.shingle, gable: 0x7a4f31, gableSkin: boards, snow: 0.24 });
  kit.gableRoof(b, { at: [0, 6.6, 0], width: 8.2, depth: 6.4, rise: 3.1, over: 0.6, gableOver: 0.6, turn: PI / 2, color: roof, skin: F.shingle, gable: red, gableSkin: boards, snow: 0.24 });
  for (const s of [-1, 1]) {
    const z = s * 4.05, t = s > 0 ? 0 : PI;
    b.cyl(white, [0, 7.9, s * 4.2], 0.85, 0.14, 'z', satin, 32);
    b.cyl(0xffffff, [0, 7.9, s * 4.24], 0.72, 0.14, 'z', F.lantern, 32);
    for (let k = 0; k < 12; k++) b.box(0x26221f, [Math.sin((k * PI) / 6) * 0.58, 7.9 + Math.cos((k * PI) / 6) * 0.58, s * 4.33], [0.05, 0.14, 0.03], matte, [0, 0, (-k * PI) / 6]);
    b.rod(0x26221f, [0, 7.9, s * 4.35], [s * 0.3, 8.15, s * 4.35], 0.03, matte, 4);
    b.rod(0x26221f, [0, 7.9, s * 4.35], [s * -0.1, 8.45, s * 4.35], 0.022, matte, 4);
    for (const x of [-1.5, 1.5]) kit.window(b, [x, 5.6, s * 3.88], [1.0, 1.3], { turn: t, panes: [2, 3], frame: red, curtains: true, sill: true });
    for (const x of [-7.4, -4.7, 4.7, 7.4]) kit.window(b, [x, 2.55, s * 3.79], [1.25, 1.55], { turn: t, panes: [2, 3], frame: red, curtains: true, sill: true });
    kit.door(b, [-1.6, 0.6, s * 3.79], [1.5, 2.45], { turn: t, double: true, color: red, frame: white, glazed: true });
    kit.door(b, [1.6, 0.6, s * 3.79], [1.5, 2.45], { turn: t, double: true, color: red, frame: white, glazed: true });
    for (const x of [-1.6, 1.6]) wreath(kit, b, F, [x, 2.45, s * 3.95], 0.26, t);
    icicles(kit, b, [-9.6, 3.72, s * 4.5], [-3.5, 3.72, s * 4.5], 18, 5 + s, 0.45);
    icicles(kit, b, [3.5, 3.72, s * 4.5], [9.6, 3.72, s * 4.5], 18, 8 + s, 0.45);
    kit.sign(b, 'JOULUTORI', [0, 4.62, s * 4.02], [3.8, 0.62], { turn: t, ink: '#f8e2a6', back: '#5c1b16' });
  }
  for (const s of [-1, 1]) for (const z of [-1.8, 1.8]) kit.window(b, [s * 9.19, 2.55, z], [1.2, 1.5], { turn: (s * PI) / 2, panes: [2, 3], frame: red, curtains: true, sill: true });
  // Canopy on the side of the platform
  const cz = 5.9;
  kit.wall(b, 0x5c3d29, [0, 3.72, cz], [16.6, 0.14, 3.6], boards);
  b.box(0xf4f7fb, [0, 3.9, cz], [16.8, 0.24, 3.8], F.snow);
  icicles(kit, b, [-8.3, 3.68, cz + 1.82], [8.3, 3.68, cz + 1.82], 50, 9, 0.35);
  for (let i = 0; i < 6; i++) {
    const x = -7.8 + i * 3.12;
    b.box(0x6a4630, [x, 1.95, cz + 1.4], [0.2, 3.5, 0.2], boards);
    for (const s of [-1, 1]) b.rod(0x6a4630, [x, 2.8, cz + 1.4], [x + s * 0.7, 3.65, cz + 1.4], 0.06, boards, 5);
    if (i < 5) { garland(kit, b, F, [x, 3.55, cz + 1.75], [x + 3.12, 3.55, cz + 1.75], { sag: 0.18 }); b.cyl(0x24211e, [x + 1.56, 3.45, cz], 0.16, 0.08, 'y', blackIron, 8, 0.04); b.cyl(0xffffff, [x + 1.56, 3.28, cz], 0.09, 0.26, 'y', F.lantern, 8); }
  }
  for (const x of [-4.7, 4.7]) {
    b.box(0x7d5233, [x, 1.05, 4.35], [2.1, 0.07, 0.5], boards);
    b.box(0x7d5233, [x, 1.42, 4.1], [2.1, 0.4, 0.06], boards);
    for (const s of [-0.85, 0.85]) b.box(0x2c2a27, [x + s, 0.82, 4.32], [0.07, 0.44, 0.44], blackIron);
  }
  // Ridge lights and chimneys
  for (const s of [-1, 1]) lightString(kit, b, F, [s * 9.7, 3.75, 4.45], [s * 9.7, 6.85, 0], { sag: 0.04, gap: 0.4 });
  for (const s of [-1, 1]) lightString(kit, b, F, [s * 9.7, 6.85, 0], [s * 9.7, 3.75, -4.45], { sag: 0.04, gap: 0.4 });
  for (const s of [-1, 1]) { lightString(kit, b, F, [s * 3.8, 6.4, 4.75], [0, 9.75, 4.75], { sag: 0.04, gap: 0.4 }); lightString(kit, b, F, [s * 3.8, 6.4, -4.75], [0, 9.75, -4.75], { sag: 0.04, gap: 0.4 }); }
  for (const x of [-6, 6]) { kit.wall(b, 0x7c5a49, [x, 6.9, -0.9], [0.85, 2.4, 0.85], brick); b.box(0x8d8f94, [x, 8.15, -0.9], [1.05, 0.12, 1.05], stone); if (x > 0) b.ball(0xf4f7fb, [x, 8.25, -0.9], [0.5, 0.12, 0.5], F.snow); else kit.smoke([x, 8.25, -0.9]); }
}
