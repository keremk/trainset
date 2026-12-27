import { wood, falseFront, railing, porchPost, thing, bunting, FLOOR } from '../shared/western.js';
import { cowboy, lady } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'town',
  name: 'Silver Spur Saloon',
  about: 'Two stories with a balcony, swinging doors and a piano that never stops',
  color: 0x86503d,
  paints: [{ name: 'Trim', color: 0xe8dcbe }, { name: 'Roof', color: 0x6a5847 }],
};

export default function (kit) {
  const b = kit.batch('Saloon'), m = wood(kit), { matte, satin } = kit.finish;
  const color = 0x86503d, trim = 0xe8dcbe, w = 13.4, d = 12.5, walk = 3.1, F = FLOOR;
  const { front, fz } = falseFront(kit, b, {
    wood: m, w, d, h: 6.9, top: 9.3, color, sides: 0x86735a, trim, crown: 'step', porch: null, walk, storeys: 2, upper: 4, door: false, curtains: true,
    sign: 'SILVER SPUR SALOON', signW: 11.2, signY: F + 7.45, ink: '#f4e3b2', back: '#4a1d16', seed: 4,
  });
  kit.sign(b, 'EST. 1887', [0, F + 9.75, fz + 0.03], [3.6, 0.6], { ink: '#4a1d16', back: '#e8dcbe' });

  // Swinging doors in a lit doorway
  const room = kit.glow(0xffa552, 1.5, 0.12);
  b.box(0x2b1a10, [0, F + 1.25, fz + 0.01], [1.75, 2.5, 0.06], matte);
  b.box(0xffffff, [0, F + 1.25, fz + 0.045], [1.5, 2.4, 0.02], room);
  for (const s of [-1, 1]) {
    b.box(trim, [s * 0.86, F + 1.28, fz + 0.08], [0.16, 2.56, 0.2], satin);
    b.stamp([s * 0.76, F + 0.5, fz + 0.14], [0, s * -0.42, 0], 1, () => b.move({ does: 'sway', at: [0, 0, 0], axis: 'y', angle: 0.34, seconds: 2.3, start: s * 0.2 }, () => {
      const q = -s * 0.36;
      for (const u of [0.02, 0.7]) b.box(0x7a4a26, [-s * u, 0.62, 0], [0.09, 1.3 - u * 0.12, 0.05], satin);
      for (const y of [0.05, 0.62, 1.16]) b.box(0x7a4a26, [q, y, 0], [0.7, 0.1, 0.05], satin);
      for (let i = 0; i < 10; i++) b.box(0x8f5a30, [q, 0.14 + i * 0.1 + (i > 4 ? 0.04 : 0), 0], [0.62, 0.075, 0.025], satin, [0.5, 0, 0]);
    }));
  }
  // Longhorn skull over the door
  b.ball(0xe6dcc6, [0, F + 2.92, fz + 0.16], [0.13, 0.2, 0.1], matte);
  b.pipe(0xd9cba9, [[-0.95, F + 3.13, fz + 0.2], [-0.5, F + 2.98, fz + 0.16], [0, F + 3.03, fz + 0.14], [0.5, F + 2.98, fz + 0.16], [0.95, F + 3.13, fz + 0.2]], 0.04, matte);

  // The balcony all the way across
  const by = F + 3.42, bz = front + walk;
  b.box(0x86705a, [0, by - 0.06, front + 0.2 + walk / 2 - 0.1], [w + 0.5, 0.1, walk], m.deck);
  b.box(trim, [0, by - 0.2, bz + 0.05], [w + 0.6, 0.24, 0.14], satin);
  for (const s of [-1, 1]) b.box(trim, [s * (w / 2 + 0.24), by - 0.2, front + walk / 2 + 0.15], [0.12, 0.24, walk - 0.1], satin);
  for (let i = 0; i <= 17; i++) b.box(0x7a634a, [(i / 17 - 0.5) * w, by - 0.17, front + walk / 2 + 0.1], [0.09, 0.14, walk - 0.2], matte);
  const posts = [-1, -0.62, -0.18, 0.18, 0.62, 1].map((k) => (k * w) / 2);
  for (const x of posts) {
    porchPost(b, kit, x, bz, F, by - 0.3, trim);
    porchPost(b, kit, x, bz, by, by + 2.62, trim);
  }
  for (let i = 0; i < 5; i++) railing(b, kit, [posts[i] + 0.07, bz], [posts[i + 1] - 0.07, bz], by, { color: trim, fancy: true });
  for (const s of [-1, 1]) railing(b, kit, [(s * w) / 2, front + 0.3], [(s * w) / 2, bz - 0.07], by, { color: trim, fancy: true });
  const run = walk + 0.5, drop = 0.6;
  b.box(trim, [0, by + 2.66, bz], [w + 0.35, 0.16, 0.14], satin);
  b.box(0x6a5847, [0, by + 3.0, front + 0.2 + run / 2], [w + 0.9, 0.08, Math.hypot(run, drop)], m.shingle, [Math.atan2(drop, run), 0, 0]);
  for (let i = 0; i <= 17; i++) b.box(0x6a553d, [(i / 17 - 0.5) * (w + 0.5), by + 2.91, front + 0.2 + run / 2], [0.07, 0.11, run], matte, [Math.atan2(drop, run), 0, 0]);
  kit.door(b, [0, by, fz], [1.2, 2.2], { double: true, color: 0x5b3420, glazed: true });
  // Bunting under the rail
  for (let i = 0; i < 5; i++) {
    const x = (posts[i] + posts[i + 1]) / 2, r = Math.min(0.75, (posts[i + 1] - posts[i]) * 0.36);
    bunting(b, kit, x, by + 0.93, bz + 0.08, r);
  }
  // A board that hangs over the walk, posters and lamps
  b.rod(0x2a2622, [w / 2 - 1.2, by - 0.5, bz - 0.9], [w / 2 - 1.2, by - 0.5, bz + 0.6], 0.025, satin, 6);
  kit.sign(b, 'BEER 5¢', [w / 2 - 1.2, by - 0.92, bz - 0.15], [1.4, 0.66], { ink: '#2a1a10', back: '#e8d8a8', turn: Math.PI / 2, both: true });
  for (const [x, t] of [[-1.55, 'WANTED'], [1.55, 'DANCE SAT.']]) kit.sign(b, t, [x, F + 1.75, fz + 0.03], [0.55, 0.75], { ink: '#3a2415', back: '#e6d7ae' });
  for (const x of [-4.4, -1.4, 1.4, 4.4]) thing.lantern(b, kit, x, F + 2.7, front + 1.6);
  for (const x of [-3.2, 3.2]) thing.lantern(b, kit, x, by + 2.3, front + 1.7);

  // On the walk: barrels, a card game, a rocking chair
  thing.barrel(b, kit, -w / 2 + 0.5, F, front + 0.75);
  thing.barrel(b, kit, -w / 2 + 1.15, F, front + 0.62, 0.86);
  thing.crate(b, kit, w / 2 - 0.55, F, front + 0.6, 0.8, 0.5, 0.55, 0.1);
  thing.crate(b, kit, w / 2 - 0.5, F + 0.5, front + 0.62, 0.65, 0.4, 0.5, -0.2);
  thing.rocker(b, kit, 5.1, F, front + 1.25, 0.25);
  thing.bench(b, kit, 2.9, F, front + 0.72, 1.7);
  const table = [-3.7, front + 1.55];
  b.cyl(0x6a452a, [table[0], F + 0.74, table[1]], 0.5, 0.05, 'y', satin, 18);
  b.cyl(0x3f2a1a, [table[0], F + 0.37, table[1]], 0.06, 0.74, 'y', satin, 8);
  b.cyl(0x3f2a1a, [table[0], F + 0.03, table[1]], 0.28, 0.05, 'y', satin, 12);
  for (let i = 0; i < 7; i++) b.box(0xf0e8d6, [table[0] - 0.25 + i * 0.08, F + 0.77, table[1] + 0.12 * Math.sin(i * 2)], [0.06, 0.004, 0.09], matte, [0, i, 0]);
  b.cyl(0x6b4a1e, [table[0] + 0.24, F + 0.88, table[1] - 0.18], 0.035, 0.22, 'y', kit.finish.enamel, 8, 0.018);
  const seat = (dx, dz, turn, person) => {
    const [x, z] = [table[0] + dx, table[1] + dz];
    b.cyl(0x6a452a, [x, F + 0.44, z], 0.18, 0.05, 'y', satin, 10);
    for (const s of [0, 1, 2]) b.rod(0x4f3320, [x + 0.12 * Math.cos(s * 2.1), F, z + 0.12 * Math.sin(s * 2.1)], [x, F + 0.44, z], 0.018, satin, 4);
    b.stamp([x, F + 0.5, z], [0, turn, 0], 1, person);
  };
  seat(-0.95, 0.05, Math.PI / 2, () => cowboy(kit, b, { legs: 'sit', left: 'hold', right: 'hold', shirt: 0x7a3a2c, vest: 0x2f2a26, hat: 0x3a2c22, moustache: 0x2c1d14 }));
  seat(0.95, 0, -Math.PI / 2, () => cowboy(kit, b, { legs: 'sit', left: 'drink', right: 'hold', shirt: 0xcabf9f, vest: 0x5a4632, hat: 0xb9a07a, trousers: 0x4c4338 }));

  // The ladies of the Silver Spur: three on the balcony, two at the door
  const stand = (x, y, z, turn, draw) => b.stamp([x, y, z], [0, turn, 0], 1, draw);
  stand(-4.0, by, bz - 0.55, 0.15, () => lady(kit, b, { dress: 0xa8283a, trim: 0x1f1a1c, hair: 0x6b3a1c, off: true, feather: 0xe8d9b0, left: 'wave', right: 'hip' }));
  stand(-3.0, by, bz - 0.6, -0.35, () => lady(kit, b, { dress: 0x2f6b5a, trim: 0xe9d7a6, hair: 0x2c1b14, off: true, feather: 0xb8323a, left: 'fan', right: 'clasp' }));
  stand(3.6, by, bz - 0.6, -0.1, () => lady(kit, b, { dress: 0x6d3f7c, trim: 0xe7d3c0, hair: 0xb98a4a, off: true, feather: 0xf0e7d3, left: 'clasp', right: 'wave' }));
  stand(-1.55, F, front + 2.2, 0.5, () => lady(kit, b, { dress: 0xb8862f, trim: 0x3a1f1a, hair: 0x4a2a18, off: true, feather: 0x8c2f39, left: 'hip', right: 'fan' }));
  stand(1.75, F, front + 2.1, -0.9, () => lady(kit, b, { dress: 0x31506e, trim: 0xefe5cf, hair: 0x7a4a26, hat: 0x2a3b50, left: 'clasp', right: 'clasp' }));
  stand(0.95, F, front + 2.45, 1.9, () => cowboy(kit, b, { left: 'hip', right: 'stand', shirt: 0x496277, hat: 0x8c6b45, chaps: 0x6d4a2c }));
  stand(posts[4] - 0.25, F, bz - 0.3, 0.3, () => cowboy(kit, b, { legs: 'cross', left: 'belt', right: 'drink', shirt: 0x8a8f72, vest: 0x3b2a1f, hat: 0x2c231d, bandana: 0x2f4c78, moustache: 0x5a3a22 }));
  stand(-0.15, F, fz + 0.75, 0, () => cowboy(kit, b, { hat: 0, apron: 0xe9e3d3, shirt: 0xe4dccb, vest: 0x26221f, gun: false, bandana: 0, moustache: 0x2a1b12, left: 'hip', right: 'hold', trousers: 0x2d2a28 }));
}
