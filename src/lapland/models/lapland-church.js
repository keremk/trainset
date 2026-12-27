import { winter, wreath, icicles, garland } from '../shared/winter.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'worship', name: 'Lapland church', about: 'Red timber church with white corners and a shingled spire', color: 0x8c2a20, paints: [{ name: 'Trim', color: 0xf1ece0 }] };
export default function (kit) {
  const b = joined(kit, 'Church'), F = winter(kit), { boards, stone, matte, satin, metal, blackIron } = kit.finish, { PI } = kit;
  const red = 0x8c2a20, white = 0xf1ece0, [w, h, d] = [8.4, 4.6, 12];
  kit.wall(b, 0x85868a, [0, 0.35, -1.5], [w + 0.4, 0.7, d + 0.4], stone);
  kit.wall(b, red, [0, 0.7 + h / 2, -1.5], [w, h, d], boards);
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 22; i++) b.box(red, [(s * w) / 2, 0.7 + h / 2, -1.5 + (i / 22 - 0.5) * d], [0.09, h, 0.07], matte);
    for (const z of [-7.5, 4.5]) b.box(white, [(s * w) / 2, 0.7 + h / 2, z], [0.32, h, 0.32], satin);
    for (const z of [-5.6, -2.8, 0, 2.6]) {
      kit.window(b, [s * (w / 2 + 0.06), 3.0, z], [1.1, 2.3], { turn: (s * PI) / 2, panes: [2, 4], frame: white });
      b.cyl(white, [s * (w / 2 + 0.05), 4.22, z], 0.62, 0.1, 'x', satin, 20);
      b.cyl(0xffffff, [s * (w / 2 + 0.1), 4.22, z], 0.46, 0.06, 'x', kit.finish.glass, 20);
    }
    icicles(kit, b, [s * (w / 2 + 0.6), 5.1, -7.8], [s * (w / 2 + 0.6), 5.1, 4.6], 26, 4 + s, 0.4);
  }
  kit.gableRoof(b, { at: [0, 0.7 + h, -1.5], width: d, depth: w, rise: 5.2, over: 0.6, turn: PI / 2, color: 0x3c3f45, skin: F.shingle, gable: red, gableSkin: boards, snow: 0.24 });
  // Tower in front
  const tz = 5.4, tw = 4.2, th = 11;
  kit.wall(b, 0x85868a, [0, 0.35, tz], [tw + 0.4, 0.7, tw + 0.4], stone);
  kit.wall(b, red, [0, 0.7 + th / 2, tz], [tw, th, tw], boards);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(white, [(x * tw) / 2, 0.7 + th / 2, tz + (z * tw) / 2], [0.32, th, 0.32], satin);
  for (const y of [6.6, 9.0, 11.6]) b.box(white, [0, y, tz], [tw + 0.36, 0.2, tw + 0.36], satin);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2, c = Math.cos(a), s = Math.sin(a), at = (q, y) => [s * q, y, tz + c * q];
    b.box(0x2a2320, at(tw / 2 + 0.02, 10.3), [i % 2 ? 0.08 : 1.7, 1.9, i % 2 ? 1.7 : 0.08], matte);
    for (let k = 0; k < 7; k++) b.box(white, at(tw / 2 + 0.07, 9.55 + k * 0.26), [i % 2 ? 0.1 : 1.6, 0.07, i % 2 ? 1.6 : 0.1], satin);
    // Clock faces
    b.cyl(white, at(tw / 2 + 0.06, 7.8), 0.82, 0.1, i % 2 ? 'x' : 'z', satin, 28);
    b.cyl(0x23262b, at(tw / 2 + 0.1, 7.8), 0.7, 0.08, i % 2 ? 'x' : 'z', satin, 28);
    for (let k = 0; k < 12; k++) { const q = (k * PI) / 6, u = Math.sin(q) * 0.58; b.stone(0xe7c063, [s * (tw / 2 + 0.16) + c * u, 7.8 + Math.cos(q) * 0.58, tz + c * (tw / 2 + 0.16) - s * u], [0.05, 0.05, 0.05], metal); }
    b.rod(0xe7c063, at(tw / 2 + 0.17, 7.8), [s * (tw / 2 + 0.17) + c * 0.25, 8.12, tz + c * (tw / 2 + 0.17) - s * 0.25], 0.03, metal, 4);
    b.rod(0xe7c063, at(tw / 2 + 0.17, 7.8), [s * (tw / 2 + 0.17), 8.36, tz + c * (tw / 2 + 0.17)], 0.024, metal, 4);
  }
  // Spire with snow on its shoulders
  b.add(new kit.T.CylinderGeometry(1.75, 3.45, 1.3, 4), 0x3c3f45, [0, 12.35, tz], [1, 1, 1], F.shingle, [0, PI / 4, 0]);
  b.add(new kit.T.CylinderGeometry(1.7, 3.2, 1.2, 4), 0xf4f7fb, [0, 12.55, tz], [1, 1, 1], F.snow, [0, PI / 4, 0]);
  b.cyl(0x44474e, [0, 16.4, tz], 1.65, 7.0, 'y', F.shingle, 8, 0.05);
  b.cyl(0xf4f7fb, [0, 13.1, tz], 1.9, 0.35, 'y', F.snow, 8, 1.5);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.cyl(0x44474e, [x * 1.75, 13.2, tz + z * 1.75], 0.4, 2.1, 'y', F.shingle, 6, 0.02); b.ball(0xe7c063, [x * 1.75, 14.3, tz + z * 1.75], [0.1, 0.1, 0.1], metal); }
  b.ball(0xe7c063, [0, 20, tz], [0.22, 0.22, 0.22], metal);
  b.box(0xe7c063, [0, 20.9, tz], [0.1, 1.6, 0.1], metal);
  b.box(0xe7c063, [0, 21.15, tz], [0.8, 0.1, 0.1], metal);
  // Portal
  for (let i = 0; i < 3; i++) kit.wall(b, 0x8d8f94, [0, 0.12 + i * 0.23, tz + 3.4 - i * 0.36], [3.6 - i * 0.3, 0.24, 1.1], stone);
  kit.door(b, [0, 0.7, tz + tw / 2 + 0.05], [1.9, 2.8], { double: true, color: 0x5a3a24, frame: white });
  kit.gableRoof(b, { at: [0, 3.8, tz + tw / 2 + 0.55], width: 1.5, depth: 2.6, rise: 1.2, over: 0.2, turn: PI / 2, color: 0x3c3f45, gable: white, snow: 0.18 });
  for (const s of [-1, 1]) b.rod(white, [s * 1.2, 0.7, tz + tw / 2 + 1.1], [s * 1.2, 3.85, tz + tw / 2 + 1.1], 0.09, satin, 8);
  garland(kit, b, F, [-1.3, 3.75, tz + tw / 2 + 1.25], [1.3, 3.75, tz + tw / 2 + 1.25], { sag: 0.3 });
  wreath(kit, b, F, [0, 5.9, tz + tw / 2 + 0.14], 0.55);
}
