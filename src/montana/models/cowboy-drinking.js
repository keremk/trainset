import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Thirsty cowboy',
  about: 'Full beard and a glass of beer',
  color: 0x6b3a34,
  paints: [{ name: 'Vest', color: 0x4a3524 }, { name: 'Hat', color: 0x8a6a45 }],
};
export default function (kit) {
  const b = joined(kit, 'Thirsty cowboy');
  cowboy(kit, b, { shirt: 0x6b3a34, vest: 0x4a3524, hat: 0x8a6a45, left: 'stand', right: 'drink', beard: 0x4a3322, hair: 0x4a3322 });
}
