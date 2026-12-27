import { wood, falseFront, railing, porchPost, thing, FLOOR } from '../shared/western.js';
import { cowboy, lady } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'town',
  name: 'Grand Montana Hotel',
  about: 'The best beds between Helena and the Divide',
  color: 0xb6a273,
  paints: [{ name: 'Trim', color: 0x3f5d4c }],
};

export default function (kit) {
  const b = kit.batch('Hotel'), m = wood(kit), { matte, satin } = kit.finish;
  const w = 14.5, d = 13, walk = 2.9, trim = 0xede3c8, F = FLOOR;
  const { front, fz } = falseFront(kit, b, {
    wood: m, w, d, h: 6.9, top: 8.7, color: 0xb6a273, sides: 0xa39068, trim, crown: 'arch', porch: null, walk, storeys: 2, upper: 5, curtains: true, blind: 0x3f5d4c,
    sign: 'GRAND MONTANA HOTEL', signW: 11.6, signY: F + 7.15, ink: '#efe3bd', back: '#2f4a3b', seed: 12, doorColor: 0x3f5d4c,
  });
  kit.sign(b, '1899', [0, F + 9.55, fz + 0.03], [2.1, 0.75], { ink: '#2f4a3b', back: 'none' });
  // Porch in the middle, with a small balcony above the door
  const by = F + 3.3, bz = front + walk, half = w / 2;
  for (const x of [-1, -0.66, -0.24, 0.24, 0.66, 1]) porchPost(b, kit, x * half, bz, F, by - 0.26, trim);
  b.box(trim, [0, by - 0.18, bz], [w + 0.35, 0.2, 0.15], satin);
  const run = walk + 0.35;
  for (const s of [-1, 1]) {
    const long = half * 0.76 + 0.3;
    b.box(0x5b6157, [s * (half + 0.3 - long / 2), by + 0.12, front + 0.2 + run / 2], [long, 0.07, Math.hypot(run, 0.5)], m.tin, [Math.atan2(0.5, run), 0, 0]);
  }
  b.box(0x86705a, [0, by - 0.04, front + 0.2 + walk / 2], [half * 0.52, 0.1, walk + 0.1], m.deck);
  railing(b, kit, [-half * 0.25, bz], [half * 0.25, bz], by, { color: trim, fancy: true });
  for (const s of [-1, 1]) railing(b, kit, [s * half * 0.25, front + 0.3], [s * half * 0.25, bz], by, { color: trim, fancy: true });
  for (const s of [-1, 1]) {
    railing(b, kit, [s * half, bz], [s * half * 0.66, bz], F, { color: trim });
    railing(b, kit, [s * half * 0.66, bz], [s * half * 0.24 + s * 0.05, bz], F, { color: trim });
  }
  // A flag, rockers and luggage
  b.rod(0xd9cfb8, [half * 0.25, by + 0.9, bz], [half * 0.25 + 0.7, by + 4.1, bz + 0.8], 0.035, satin, 6);
  for (let i = 0; i < 13; i++) b.box(i % 2 ? 0xece5d3 : 0x9a3029, [half * 0.25 + 1.4, by + 2.92 + i * 0.077, bz + 0.78 + Math.sin(i) * 0.012], [1.7, 0.078, 0.02], matte, [0, 0.25, 0]);
  b.box(0x2f4668, [half * 0.25 + 0.95, by + 3.61, bz + 0.9], [0.72, 0.54, 0.04], matte, [0, 0.25, 0]);
  for (const x of [-6.2, -5.1, 5.6]) thing.rocker(b, kit, x, F, front + 1.35, x > 0 ? -0.2 : 0.2, 0x4d5d4a);
  thing.bench(b, kit, 3.4, F, front + 0.62, 1.8, 0, 0x4d5d4a);
  for (const x of [-4.7, 0, 4.7]) thing.lantern(b, kit, x, F + 2.6, front + 1.5);
  const trunk = (x, y, z, s, c, t) => b.stamp([x, y, z], [0, t, 0], s, () => {
    b.round(c, [0, 0.28, 0], [0.95, 0.56, 0.55], 0.05, satin);
    for (const u of [-0.32, 0.32]) b.box(0xb08a4a, [u, 0.28, 0], [0.06, 0.58, 0.57], satin);
    b.box(0xc6a35a, [0, 0.38, 0.29], [0.1, 0.1, 0.02], satin);
  });
  trunk(-2.6, F, front + 1.0, 1, 0x4c3423, 0.1);
  trunk(-2.55, F + 0.56, front + 1.0, 0.8, 0x37504a, -0.12);
  trunk(-1.75, F, front + 0.95, 0.75, 0x6d3427, 0.3);
  // Guests
  b.stamp([-5.1, F + 0.45, front + 1.33], [0, 0.2, 0], 1, () => lady(kit, b, { seated: true, dress: 0x7c5a78, trim: 0xeee4cf, hat: 0xe5d6ad, left: 'fan', right: 'clasp', hair: 0x9a9088 }));
  b.stamp([5.6, F + 0.45, front + 1.35], [0, -0.2, 0], 1, () => cowboy(kit, b, { legs: 'sit', hat: 0, bowler: 0x23201e, coat: 0x3b3f47, vest: 0x5a4d38, trousers: 0x3b3f47, bandana: 0, gun: false, left: 'hold', right: 'hold', beard: 0x9a9088 }));
  b.box(0xeae2cd, [5.52, F + 0.75, front + 1.72], [0.42, 0.34, 0.01], matte, [-0.5, -0.2, 0]);
  b.stamp([0.9, F, front + 1.7], [0, -0.5, 0], 1, () => lady(kit, b, { dress: 0xd9cdb0, trim: 0x8a5a44, hat: 0xcdb27a, parasol: 0xe9d9c4, left: 'parasol', right: 'down', hair: 0x3c2418 }));
  b.stamp([-0.9, F, front + 1.5], [0, 0.6, 0], 1, () => cowboy(kit, b, { hat: 0, bowler: 0x2c2724, coat: 0x4a4238, vest: 0x7a6a45, trousers: 0x57504a, bandana: 0, gun: false, left: 'belt', right: 'hip', moustache: 0x5a3a22 }));
  b.stamp([0.3, by, bz - 0.6], [0, 0.1, 0], 1, () => lady(kit, b, { dress: 0x4a6b78, trim: 0xf1ead8, hair: 0xa8793f, left: 'clasp', right: 'wave' }));
}
