import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Town marshal',
  about: 'Silver mustache and a brass star',
  color: 0xe6dcc4,
  paints: [{ name: 'Vest', color: 0x2b2825 }, { name: 'Hat', color: 0xd9cba8 }],
};
export default function (kit) {
  const b = joined(kit, 'Town marshal');
  cowboy(kit, b, { star: true, shirt: 0xe6dcc4, vest: 0x2b2825, hat: 0xd9cba8, moustache: 0x8a8178, hair: 0x8a8179, left: 'belt', right: 'belt' });
}
