import { wood, thing } from '../shared/western.js';
import { cowboy } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'work',
  name: 'Silver Lode mine',
  about: 'Timber headframe, a hoist house with a boiler and an ore bin',
  color: 0x6f5b45,
  paints: [{ name: 'Hoist house', color: 0x85553a }],
};

export default function (kit) {
  const b = kit.batch('Mine'), m = wood(kit), { matte, satin, blackIron, steel } = kit.finish, c = 0x6f5b45, H = 11.5, f = kit.finish.boards;
  // Headframe over the shaft, with back stays towards the hoist
  const leg = (s, k, y) => [s * (1.7 - (y / H) * 0.75), y, 2.2 + k * (1.7 - (y / H) * 0.75)];
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.rod(c, leg(s, k, 0), leg(s, k, H), 0.17, f, 6);
  for (let i = 0; i < 4; i++) {
    const y = 0.4 + i * 2.75, u = y + 2.75;
    for (const s of [-1, 1]) {
      b.rod(c, leg(-1, s, y), leg(1, s, y), 0.1, f, 5);
      b.rod(c, leg(s, -1, y), leg(s, 1, y), 0.1, f, 5);
      b.rod(c, leg(-1, s, y), leg(1, s, u), 0.07, f, 4);
      b.rod(c, leg(s, 1, y), leg(s, -1, u), 0.07, f, 4);
    }
  }
  for (const s of [-1, 1]) {
    b.rod(c, [s * 0.95, H - 0.4, 1.4], [s * 1.5, 0, -4.2], 0.17, f, 6);
    b.rod(c, [s * 1.18, 5.6, -1.2], [s * 1.3, 5.6, 1.1], 0.09, f, 5);
  }
  b.box(c, [0, H, 2.2], [2.9, 0.22, 2.9], f);
  for (const s of [-0.5, 0.5]) {
    // One cage goes up while the other goes down.
    b.move({ does: 'turn', at: [s, H + 1.05, 2.1], axis: 'x', seconds: s * 8.4 }, () => {
      b.ring(0x3b3835, [s, H + 1.05, 2.1], 0.86, 0.09, 'x', steel);
      for (let i = 0; i < 6; i++) b.rod(0x3b3835, [s, H + 1.05, 2.1], [s, H + 1.05 + Math.sin(i * 1.047) * 0.84, 2.1 + Math.cos(i * 1.047) * 0.84], 0.03, steel, 4);
    });
    b.rod(0x2a2622, [s, H + 1.8, 1.7], [s * 0.7, 3.3, -5.6], 0.025, blackIron, 4);
    b.rod(0x2a2622, [s, H + 1.05, 2.96], [s, 0.6, 2.9], 0.025, blackIron, 4);
  }
  kit.gableRoof(b, { at: [0, H + 2.1, 2.2], width: 3, depth: 3, rise: 0.8, over: 0.35, gableOver: 0.3, color: 0x5f5143, skin: m.tin, gable: c, gableSkin: m.planks });
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(c, [s * 1.3, H + 1.1, 2.2 + k * 1.3], [0.16, 2.1, 0.16], f);
  b.box(0x15110e, [0, 0.12, 2.2], [2.4, 0.1, 2.4], matte);
  // Hoist house
  const z = -7.2, w = 8.4, d = 5.6, h = 3.5, wall = 0x85553a;
  b.box(0x7c7467, [0, 0.12, z], [w + 0.2, 0.5, d + 0.2], kit.finish.stone);
  b.box(wall, [0, h / 2 + 0.2, z], [w, h, d], m.planks);
  kit.gableRoof(b, { at: [0, h + 0.2, z], width: w, depth: d, rise: 1.8, over: 0.5, gableOver: 0.5, color: 0x6a5a4c, skin: m.tin, gable: wall, gableSkin: m.planks });
  for (const x of [-2.9, 2.9]) kit.window(b, [x, 2, z + d / 2 + 0.01], [1.3, 1.5], { panes: [3, 3], frame: 0xd8cba9, sill: true });
  b.box(0x17110d, [0, 1.7, z + d / 2 + 0.02], [2.2, 2.6, 0.04], matte);
  for (const s of [-1, 1]) kit.window(b, [s * (w / 2 + 0.01), 2, z], [1.3, 1.5], { turn: (s * Math.PI) / 2, panes: [3, 3], frame: 0xd8cba9, sill: true });
  b.cyl(0x34302c, [-2.6, 6.6, z - 1], 0.32, 6.4, 'y', blackIron, 14);
  b.cyl(0x34302c, [-2.6, 9.7, z - 1], 0.4, 0.2, 'y', blackIron, 14);
  kit.smoke([-2.6, 9.9, z - 1], { size: 0.9, height: 5.5, color: 0x9a948c });
  kit.sign(b, 'SILVER LODE MINING CO.', [0, 3.35, z + d / 2 + 0.06], [5.6, 0.55], { ink: '#efe3c4', back: '#33302b' });
  // Ore cart track, dump and bin
  for (const s of [-0.3, 0.3]) b.rod(0x5d5a55, [1.2, 0.14, 2.2 + s], [6.4, 0.14, 2.2 + s], 0.035, steel, 4);
  for (let i = 0; i < 8; i++) b.box(0x5b4838, [1.6 + i * 0.65, 0.07, 2.2], [0.14, 0.09, 1.0], matte);
  for (const x of [3.0, 5.0]) {
    b.box(0x4a4641, [x, 0.72, 2.2], [1.25, 0.6, 0.8], satin);
    for (const u of [-0.35, 0.35]) for (const s of [-1, 1]) b.cyl(0x33302d, [x + u, 0.3, 2.2 + s * 0.32], 0.16, 0.06, 'z', steel, 10);
    for (let i = 0; i < 14; i++) b.stone([0x77808a, 0x8f8a7c, 0x6b7368][i % 3], [x - 0.45 + (i % 5) * 0.22, 1.04 + (i % 2) * 0.07, 1.95 + (i % 3) * 0.24], [0.14, 0.12, 0.13], kit.finish.stone, [i, i, 0]);
  }
  const r = kit.random(3);
  b.cyl(0x756f63, [6.6, 0.55, 4.4], 2.15, 1.15, 'y', kit.finish.stone, 14, 0.35);
  for (let i = 0; i < 80; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 2.3; b.stone([0x7d7a70, 0x8c8472, 0x6a6f70][i % 3], [6.6 + Math.cos(a) * q, 0.05 + (2.3 - q) * 0.62, 4.4 + Math.sin(a) * q], [0.2 + r() * 0.25, 0.16 + r() * 0.16, 0.2 + r() * 0.2], kit.finish.stone, [r() * 3, r() * 3, 0]); }
  for (const [x, zz] of [[-3.4, 0.6], [-3.9, 1.3], [-3.2, 1.5]]) thing.barrel(b, kit, x, 0, zz);
  thing.crate(b, kit, -3.2, 0, 2.6, 0.9, 0.5, 0.5, 0.2);
  b.stamp([3.9, 0, 3.4], [0, -0.7, 0], 1, () => cowboy(kit, b, { shirt: 0x7a7262, vest: 0, hat: 0x5a4a38, trousers: 0x4a4438, gun: false, left: 'hold', right: 'hold', beard: 0x4a3828 }));
  b.stamp([-2.3, 0, 3.8], [0, 0.6, 0], 1, () => cowboy(kit, b, { shirt: 0x5d6f86, vest: 0x3d3027, bowler: 0x2b2825, hat: 0, trousers: 0x4a4438, gun: false, left: 'belt', right: 'point', moustache: 0x4a3322 }));
}
