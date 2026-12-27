import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Camp cook',
  about: 'White apron, and coffee for the whole outfit',
  color: 0xe6dcc5,
  paints: [{ name: 'Apron', color: 0xe0d6c0 }, { name: 'Hat', color: 0x6f5a40 }],
};
export default function (kit) {
  const b = joined(kit, 'Camp cook');
  cowboy(kit, b, { shirt: 0xe6dcc5, vest: 0, apron: 0xe0d6c0, hat: 0x6f5a40, gun: false, left: 'hold', right: 'hip', beard: 0xb8b0a2, hair: 0xb8b0a2 });
}
