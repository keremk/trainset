import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Cowboy at the fence',
  about: 'Leans on the rail and watches the horses',
  color: 0x7c3f38,
  paints: [{ name: 'Vest', color: 0x4a3524 }, { name: 'Hat', color: 0xb59a6c }],
};
export default function (kit) {
  const b = joined(kit, 'Cowboy at the fence');
  cowboy(kit, b, { shirt: 0x7c3f38, vest: 0x4a3524, hat: 0xb59a6c, left: 'rest', right: 'rest', moustache: 0x3a281b });
}
