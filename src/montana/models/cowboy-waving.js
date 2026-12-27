import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Waving cowboy',
  about: 'Greets everyone who comes to town',
  color: 0x55624a,
  paints: [{ name: 'Hat', color: 0xb59a6c }, { name: 'Bandana', color: 0xa3302a }],
};
export default function (kit) {
  const b = joined(kit, 'Waving cowboy');
  cowboy(kit, b, { shirt: 0x55624a, vest: 0, hat: 0xb59a6c, bandana: 0xa3302a, left: 'stand', right: 'up' });
}
