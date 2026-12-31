import { house, wall, rubble } from '../shared/ruin.js';
import { sandbags } from '../shared/shapes.js';
export const info = {
  kind: 'building', type: 'town', name: 'Falkenried town hall', about: 'Stepped gable, balcony and a wing torn open by a bomb', color: 0xb58a63,
  paints: [{ name: 'Roof', color: 0x6b3a2a }],
};
export default function (kit) {
  const b = kit.batch('Town hall'), f = kit.finish, stone = 0xa39a86;
  const { S, Y, H } = house(kit, b, {
    w: 21, d: 12, floors: 3, fh: 3.5, rise: 6.4, seed: 14, color: 0xb58a63, roof: 0x6b3a2a, trim: stone, shutters: null, glass: 0.45, soot: 0.5, bare: -0.03,
    bites: [{ x: 9.6, y: 13.8, z: 1, r: 6.2 }, { x: -5, y: 19.5, z: -4, r: 3.4 }], blasts: { front: [{ x: -7.4, y: 6.2, r: 1.2 }], left: [{ x: 1.8, y: 8.8, r: 1.1 }] },
    chimney: [-8.4, -2], sheets: [['front', 2, 2]],
  });
  // Stepped gable over the entrance
  const steps = (x) => { const k = Math.abs(x); return k > 3.1 ? 1.4 : k > 2.3 ? 2.9 : k > 1.4 ? 4.4 : 5.7; };
  b.stamp([0, H - 0.3, 6.05], 0, () => {
    const got = wall(kit, b, { w: 7.8, t: 0.5, full: steps, cut: (x) => (x > 2.2 ? 1.9 : 1e3), color: 0xb58a63, skin: S.facade, seed: 9, step: 0.4, holes: [{ x: -1.4, y: 0.7, w: 0.8, h: 1.3 }, { x: 0, y: 0.7, w: 0.8, h: 1.3 }, { x: 1.4, y: 0.7, w: 0.8, h: 1.3 }] });
    for (const [x, y, w] of [[-3.5, 1.45, 0.95], [-2.7, 2.95, 0.95], [-1.85, 4.45, 1], [0, 5.78, 2.9]]) if (got.top(x - 0.1, x + 0.1) > y - 0.3) b.box(stone, [x, y, 0], [w, 0.16, 0.7], f.stone);
    b.cyl(0x26292b, [0, 3.4, 0.27], 0.85, 0.08, 'z', f.satin, 26);
    b.ring(0xb59a55, [0, 3.4, 0.32], 0.82, 0.045, 'z', f.metal);
    for (let i = 0; i < 12; i++) b.box(0xb59a55, [Math.sin((i * Math.PI) / 6) * 0.68, 3.4 + Math.cos((i * Math.PI) / 6) * 0.68, 0.33], [0.05, 0.14, 0.02], f.metal, [0, 0, (-i * Math.PI) / 6]);
    b.box(0xb59a55, [0.16, 3.52, 0.34], [0.05, 0.46, 0.02], f.metal, [0, 0, -0.9]);
    b.box(0xb59a55, [-0.18, 3.62, 0.35], [0.04, 0.66, 0.02], f.metal, [0, 0, 0.7]);
  });
  // Balcony on columns, with a piece of the railing gone
  b.box(stone, [0, Y + 3.45, 7.1], [7, 0.3, 2.4], f.stone);
  for (const x of [-3, -1.25, 1.25, 3]) { b.cyl(stone, [x, Y + 1.6, 7.9], 0.24, 3.4, 'y', S.stone, 14, 0.2); b.box(stone, [x, Y + 3.2, 7.9], [0.6, 0.2, 0.6], f.stone); b.box(stone, [x, Y - 0.05, 7.9], [0.62, 0.34, 0.62], f.stone); }
  for (let i = 0; i < 17; i++) if (i < 10 || i > 13) b.box(0x2f2d2a, [-3.3 + i * 0.41, Y + 4.1, 8.2], [0.05, 0.95, 0.05], f.blackIron);
  b.box(0x2f2d2a, [-1.6, Y + 4.6, 8.2], [3.6, 0.07, 0.08], f.blackIron);
  b.box(0x2f2d2a, [2.6, Y + 4.2, 8.35], [1.6, 0.07, 0.08], f.blackIron, [0.3, 0, -0.5]);
  for (let i = 0; i < 3; i++) b.box(stone, [0, 0.38 - i * 0.14, 8.6 + i * 0.4], [6.6 + i * 0.7, 0.16, 0.9], f.stone);
  kit.sign(b, 'RATHAUS', [0, Y + 3.45, 8.32], [2.6, 0.36], { ink: '#2b2622', back: '#b7ad97' });
  sandbags(kit, b, [[-3.4, 9.6], [-1.6, 10]], 4, 2);
  sandbags(kit, b, [[1.6, 10], [3.6, 9.6]], 4, 6);
  // Turret on the ridge
  b.box(0x6d5a44, [-1.2, H + 6.9, 0], [1.6, 2, 1.6], f.boards);
  for (const x of [-1.75, -0.65]) for (const z of [-0.55, 0.55]) b.box(0x4a3a2b, [x, H + 8.5, z], [0.16, 1.4, 0.16], S.wood);
  b.cyl(0x4f6a5c, [-1.2, H + 10.3, 0], 1.35, 2.4, 'y', S.tiles, 4, 0.05);
  rubble(kit, b, S, 8.2, 7.4, 2.6, 2, 1.6, 4, 0, 80);
}
