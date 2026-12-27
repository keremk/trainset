import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Cowboy',
  about: 'Thumbs in his belt, revolver on his hip',
  color: 0x5d6f86,
  paints: [{ name: 'Vest', color: 0x4a3524 }, { name: 'Hat', color: 0x8a6a45 }, { name: 'Trousers', color: 0x46506a }],
};
export default function (kit) {
  const b = joined(kit, 'Cowboy');
  cowboy(kit, b, { shirt: 0x5d6f86, vest: 0x4a3524, hat: 0x8a6a45, trousers: 0x46506a, left: 'belt', right: 'hip' });
}
