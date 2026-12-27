import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Cowboy at the campfire',
  about: 'Sits on a log with a mug of coffee',
  color: 0x7c3f38,
  paints: [{ name: 'Vest', color: 0x4a3524 }, { name: 'Hat', color: 0x8a6a45 }],
};
export default function (kit) {
  const b = joined(kit, 'Cowboy at the campfire');
  b.cyl(0x6b4e38, [0, 0.2, 0], 0.21, 0.9, 'x', kit.finish.matte, 9);
  b.stamp([0, 0.42, 0], 0, 1, () => cowboy(kit, b, { legs: 'sit', left: 'rest', right: 'drink', shirt: 0x7c3f38, vest: 0x4a3524, hat: 0x8a6a45 }));
}
