import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Prospector',
  about: 'Washes the gravel of the creek for a glint of gold',
  color: 0xa8483a,
  paints: [{ name: 'Hat', color: 0x7a6a50 }],
};
export default function (kit) {
  const b = joined(kit, 'Prospector');
  b.cyl(0x5f5a52, [0, 1.12, 0.36], 0.2, 0.07, 'y', kit.finish.metal, 14, 0.26);
  cowboy(kit, b, { shirt: 0xa8483a, vest: 0, hat: 0x7a6a50, beard: 0xc9c0ae, hair: 0xc9c0ae, left: 'hold', right: 'hold', gun: false });
}
