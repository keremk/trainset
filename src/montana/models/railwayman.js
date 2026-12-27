import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'staff',
  name: 'Railroad worker',
  about: 'Overalls, red bandana and a striped cap',
  color: 0x54708a,
  paints: [{ name: 'Cap', color: 0x35332f }, { name: 'Trousers', color: 0x43566c }],
};
export default function (kit) {
  const b = joined(kit, 'Railroad worker');
  cowboy(kit, b, { hat: 0, cap: 0x35332f, trousers: 0x43566c, gun: false, bandana: 0xa8322c, shirt: 0x54708a, vest: 0, left: 'hold', right: 'point' });
}
