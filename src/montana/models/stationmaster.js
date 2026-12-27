import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'staff',
  name: 'Stationmaster',
  about: 'Raises a hand when the express is due',
  color: 0x2b3140,
  paints: [{ name: 'Cap', color: 0x23262e }],
};
export default function (kit) {
  const b = joined(kit, 'Stationmaster');
  cowboy(kit, b, { hat: 0, cap: 0x23262e, coat: 0x2b3140, vest: 0x2b3140, trousers: 0x2b3140, shirt: 0xeee7d8, bandana: 0, gun: false, left: 'hold', right: 'up', beard: 0xb8b0a2, hair: 0xb8b0a2 });
}
