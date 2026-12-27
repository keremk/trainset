import { wood, thing } from '../shared/western.js';
import { cowboy, lady } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'station',
  name: 'Copper Bluff depot',
  about: 'Deep eaves, a bay window for the telegraph and a freight room',
  color: 0xa5673f,
  paints: [{ name: 'Lower boards', color: 0x5f3a28 }, { name: 'Trim', color: 0xe6d9b8 }],
};

export default function (kit) {
  const b = kit.batch('Depot'), m = wood(kit), { matte, satin } = kit.finish;
  const w = 19, d = 6.6, h = 3.7, F = 0.05, z = d / 2, wall = 0xa5673f, low = 0x5f3a28, trim = 0xe6d9b8;
  kit.wall(b, 0x7f776a, [0, F / 2, 0], [w + 0.2, F, d + 0.2], kit.finish.stone);
  b.box(wall, [0, F + h / 2, 0], [w, h, d], m.siding);
  // Upright boards below, a rail, trim at the corners
  b.box(low, [0, F + 0.55, 0], [w + 0.08, 1.1, d + 0.08], m.planks);
  b.box(trim, [0, F + 1.13, 0], [w + 0.16, 0.09, d + 0.16], satin);
  b.box(trim, [0, F + h - 0.12, 0], [w + 0.12, 0.2, d + 0.12], satin);
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(trim, [(s * w) / 2, F + h / 2, k * z], [0.2, h, 0.2], satin);
  const roof = 0x5d4a3e, top = F + h;
  kit.gableRoof(b, { at: [0, top, 0], width: w, depth: d, rise: 2.05, over: 1.45, gableOver: 1.3, color: roof, skin: m.shingle, gable: wall, gableSkin: m.siding });
  // Brackets under the eaves
  for (let i = 0; i < 8; i++)
    for (const s of [-1, 1]) {
      const x = -w / 2 + 0.4 + (i * (w - 0.8)) / 7;
      b.rod(trim, [x, top - 1.55, s * (z + 0.03)], [x, top - 0.85, s * (z + 1.1)], 0.06, satin, 5);
      b.rod(trim, [x, top - 0.2, s * z], [x, top - 0.98, s * (z + 1.32)], 0.055, satin, 5);
      b.box(trim, [x, top - 0.9, s * (z + 0.05)], [0.13, 1.4, 0.1], satin);
    }
  // Bay window of the telegraph office, towards the track
  b.box(low, [-1.2, F + 0.55, z + 0.4], [2.9, 1.1, 0.8], m.planks);
  b.box(wall, [-1.2, F + 2.25, z + 0.38], [2.8, 2.3, 0.76], m.siding);
  b.box(trim, [-1.2, F + 3.36, z + 0.42], [3.0, 0.14, 0.92], satin);
  b.box(trim, [-1.2, F + 1.13, z + 0.42], [3.0, 0.09, 0.92], satin);
  for (const s of [-0.7, 0.7]) kit.window(b, [-1.2 + s, F + 2.2, z + 0.77], [1.1, 1.7], { panes: [2, 2], frame: trim });
  for (const s of [-1, 1]) kit.window(b, [-1.2 + s * 1.41, F + 2.2, z + 0.38], [0.5, 1.7], { turn: (s * Math.PI) / 2, panes: [1, 2], frame: trim });
  // Waiting room, ticket door and the wide freight doors
  for (const k of [1, -1]) {
    const f = k * (z + 0.02), turn = k > 0 ? 0 : Math.PI;
    for (const x of [-8.1, -4.6]) kit.window(b, [x, F + 1.95, f], [1.05, 1.75], { turn, panes: [2, 3], frame: trim, sill: true, curtains: true });
    kit.door(b, [-6.35, F, k * (z + 0.05)], [1.15, 2.3], { turn, color: 0x43594c, glazed: true });
    b.box(trim, [-6.35, F + 2.75, k * (z + 0.06)], [1.15, 0.5, 0.04], satin);
    kit.window(b, [1.9, F + 1.95, f], [1.05, 1.75], { turn, panes: [2, 3], frame: trim, sill: true });
    b.box(0x6d4a30, [5.9, F + 1.35, k * (z + 0.09)], [3.0, 2.7, 0.1], m.planks);
    for (const s of [-1, 1]) {
      b.box(trim, [5.9 + s * 1.5, F + 1.35, k * (z + 0.13)], [0.12, 2.75, 0.08], satin);
      b.rod(trim, [5.9 + s * 0.06, F + 0.15, k * (z + 0.16)], [5.9 + s * 1.42, F + 2.55, k * (z + 0.16)], 0.045, satin, 4);
    }
    b.box(0x2f2a26, [6.4, F + 2.82, k * (z + 0.17)], [4.6, 0.08, 0.06], kit.finish.blackIron);
    for (const x of [-7.3, -3.2, 3.2, 8.6]) thing.lantern(b, kit, x, F + 2.75, k * (z + 0.95));
  }
  // The name of the town on both ends and over the bay
  const name = 'COPPER BLUFF';
  for (const s of [-1, 1]) {
    kit.sign(b, name, [s * (w / 2 + 0.06), top + 0.5, 0], [3.4, 0.6], { ink: '#f0e4c2', back: '#2c2a28', turn: (s * Math.PI) / 2 });
    kit.window(b, [s * (w / 2 + 0.05), F + 1.95, 0.1], [1.05, 1.75], { turn: (s * Math.PI) / 2, panes: [2, 3], frame: trim, sill: true });
  }
  b.box(0x2c2a28, [-1.2, top + 0.05, z + 0.85], [5.6, 0.84, 0.07], satin);
  kit.sign(b, name, [-1.2, top + 0.05, z + 0.89], [5.4, 0.72], { ink: '#f0e4c2', back: '#2c2a28' });
  kit.sign(b, 'WESTERN UNION', [3.4, F + 3.15, z + 0.05], [1.9, 0.36], { ink: '#f0e4c2', back: '#24406a' });
  // Chimneys and a train order signal
  for (const x of [-5.5, 2.8]) {
    kit.wall(b, 0x87503a, [x, top + 2.5, 0], [0.66, 1.9, 0.66], kit.finish.brick);
    b.box(0x6b5b4d, [x, top + 3.5, 0], [0.84, 0.16, 0.84], kit.finish.stone);
  }
  b.cyl(0xe6d9b8, [2.6, 3.4, z + 1.62], 0.07, 6.8, 'y', satin, 8);
  b.box(0xa8322c, [3.15, 6.35, z + 1.62], [1.15, 0.24, 0.05], satin, [0, 0, 0.12]);
  b.box(0xf0e8d6, [3.5, 6.39, z + 1.65], [0.12, 0.24, 0.02], satin, [0, 0, 0.12]);
  b.cyl(0xffffff, [2.6, 6.05, z + 1.77], 0.09, 0.12, 'z', kit.glow(0xff5a3a, 3, 0.4), 10);
  // Baggage, crates and milk cans. A handcart
  for (const [x, zz, y, s] of [[4.0, 0.75, 0, 0.8], [4.0, 0.8, 0.5, 0.62], [8.0, 0.7, 0, 0.9]]) thing.crate(b, kit, x, F + y - 0.02, z + zz, s, 0.5, 0.55, 0.1 * x);
  for (const x of [8.75, 9.1, 8.95]) {
    const q = z + 0.6 + (x === 8.95 ? 0.35 : 0);
    b.cyl(0x9ba09f, [x, F + 0.3, q], 0.15, 0.6, 'y', kit.finish.steel, 12);
    b.cyl(0x9ba09f, [x, F + 0.68, q], 0.15, 0.16, 'y', kit.finish.steel, 12, 0.08);
    b.cyl(0x8a8f8e, [x, F + 0.79, q], 0.1, 0.05, 'y', kit.finish.steel, 12);
  }
  thing.bench(b, kit, -8.1, F, z + 0.45, 1.9);
  thing.bench(b, kit, -4.55, F, z + 0.45, 1.7);
  // Station agent, a waiting mother and child on the bench
  b.stamp([-5.6, F, z + 0.9], [0, 0.4, 0], 1, () => cowboy(kit, b, { hat: 0, cap: 0x23262e, coat: 0x2b3140, vest: 0x3a4152, shirt: 0xeee7d8, trousers: 0x2b3140, bandana: 0, gun: false, left: 'hold', right: 'belt', moustache: 0x7a6a58, hair: 0x7a6a58 }));
  b.stamp([-8.3, F + 0.44, z + 0.5], [0, 0.1, 0], 1, () => lady(kit, b, { seated: true, dress: 0x4f6350, trim: 0xe9dfc8, hat: 0x5c4a38, plume: 0xc9a86a, left: 'clasp', right: 'clasp' }));
}
