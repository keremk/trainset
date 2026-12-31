import { house, skins, rubble, flames } from '../shared/ruin.js';
export const info = {
  kind: 'building', type: 'work', name: 'Bombed machine works', about: 'Brick halls beside the freight siding, with a broken chimney', color: 0x7d4a37,
  paints: [{ name: 'Roof', color: 0x4a4744 }],
};
export default function (kit) {
  const b = kit.batch('Factory'), f = kit.finish, r = kit.random(12);
  const S = skins(kit, { soot: 0.75, seed: 6 });
  S.facade = S.brick;
  const look = { S, color: 0x7d4a37, roof: 0x4a4744, shutters: null, trim: 0x8f8574, chimney: null };
  b.stamp([-7, 0, 0], 0, () => house(kit, b, { ...look, w: 20, d: 12, floors: 2, fh: 4, rise: 4, seed: 31, glass: 0.25, bites: [{ x: 6.5, y: 12, z: -2, r: 6.4 }, { x: -6, y: 13.6, z: 4, r: 3 }], blasts: { front: [{ x: -4.9, y: 2.8, r: 1.3 }] }, lost: 0.04 }));
  b.stamp([9.6, 0, 0], 0, () => house(kit, b, { ...look, w: 13, d: 10.5, floors: 1, fh: 5, rise: 3.4, seed: 33, glass: 0, gut: 0.5, heaps: [[2, 5.6, 3, 1.6, 1.1]] }));
  // Chimney, snapped
  const sides = 20;
  for (let i = 0; i < 26; i++) {
    const y = 0.4 + i * 0.75, rad = 1.35 - i * 0.02;
    if (i < 22) b.cyl(0x7d4a37, [4.2, y, -7.4], rad, 0.76, 'y', S.brick, sides, rad - 0.02);
    else for (let k = 0; k < 10; k++) if (k < 10 - (i - 21) * 2.4) { const a = (k / 10) * 6.28 + 1; b.box(0x7d4a37, [4.2 + Math.cos(a) * rad * 0.93, y, -7.4 + Math.sin(a) * rad * 0.93], [0.3, 0.76, 0.62], S.brick, [0, -a, 0]); }
  }
  for (const y of [5, 9, 13]) b.ring(0x2f2d2a, [4.2, y, -7.4], 1.32, 0.05, 'y', f.blackIron);
  // Loading ramp with crates and drums
  b.box(0x8b8376, [-7, 0.55, 7.3], [19, 1.1, 2.6], S.stone);
  for (let i = 0; i < 9; i++) b.box([0x6b5636, 0x5a4b31, 0x6f6640][i % 3], [-14.6 + (i % 5) * 1.2, 1.42 + (i > 4 ? 0.62 : 0), 7.2 + (i % 2) * 0.3], [1, 0.62, 0.8], f.boards, [0, r() * 0.3, 0]);
  for (let i = 0; i < 6; i++) b.cyl([0x4b4f45, 0x5c4a35][i % 2], [-5 + (i % 3) * 0.7, 1.55, 6.9 + Math.floor(i / 3) * 0.7], 0.3, 0.9, 'y', f.satin, 14);
  b.cyl(0x4b4f45, [-2.4, 1.4, 7.4], 0.3, 0.9, 'x', f.satin, 14);
  // A crane arm fallen over the ramp
  b.rod(0x4a3a30, [2.6, 0.4, 8.4], [-1, 5.8, 5.4], 0.14, f.blackIron, 6); b.rod(0x4a3a30, [3.3, 0.4, 8.1], [-0.9, 5.9, 5.3], 0.1, f.blackIron, 6);
  rubble(kit, b, S, 1.4, -5.6, 4.6, 3, 1.8, 5, 0, 110);
  rubble(kit, b, S, 9, 0, 4.8, 3.6, 1.6, 6, 0.3, 90);
  flames(kit, b, [10.6, 1.7, 0.6], 1.8, 2);
  kit.sparks([10.6, 3, 0.6], { height: 10, amount: 26 });
  kit.smoke([10.4, 5, 0], { size: 3, height: 36, drift: 16, seconds: 14, puffs: 50, color: 0x1c1a19 });
}
