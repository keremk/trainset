import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Cowhand in chaps',
  about: 'Points out where the herd has gone',
  color: 0x9a7a4a,
  paints: [{ name: 'Chaps', color: 0x7a5230 }, { name: 'Hat', color: 0x6f5a40 }, { name: 'Bandana', color: 0x9c2f26 }],
};
export default function (kit) {
  const b = joined(kit, 'Cowhand in chaps');
  cowboy(kit, b, { shirt: 0x9a7a4a, vest: 0, hat: 0x6f5a40, chaps: 0x7a5230, bandana: 0x9c2f26, left: 'hip', right: 'point' });
}
