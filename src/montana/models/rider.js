import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
import { horse } from '../shared/animals.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Cowboy on horseback',
  about: 'Bay horse, stock saddle and a coiled rope',
  color: 0x6b3f22,
  paints: [{ name: 'Shirt', color: 0x4f6a86 }, { name: 'Hat', color: 0xa98a5e }, { name: 'Chaps', color: 0x7a5230 }],
};
export default function (kit) {
  const b = joined(kit, 'Rider');
  horse(kit, b, { coat: 0x6b3f22, step: 1, blaze: 0xe8dfcf, socks: 0xd8cfbd });
  b.stamp([0, 1.5, -0.06], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'ride', left: 'hold', right: 'rest', shirt: 0x4f6a86, chaps: 0x7a5230, hat: 0xa98a5e, bandana: 0xa3302a }));
  for (let i = 0; i < 3; i++) b.ring(0xc2aa77, [-0.33, 1.28, 0.2], 0.13 + i * 0.012, 0.016, 'x', kit.finish.matte);
}
