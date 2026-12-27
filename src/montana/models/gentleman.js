import { joined } from '../shared/joined.js';
import { cowboy } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Gentleman in a bowler',
  about: 'City coat, vest and a fine mustache',
  color: 0x3f4048,
  paints: [{ name: 'Bowler', color: 0x2b2825 }, { name: 'Vest', color: 0x5b4a3a }, { name: 'Trousers', color: 0x3a3a40 }],
};
export default function (kit) {
  const b = joined(kit, 'Gentleman in a bowler');
  cowboy(kit, b, { hat: 0, bowler: 0x2b2825, coat: 0x3f4048, vest: 0x5b4a3a, trousers: 0x3a3a40, bandana: 0, shirt: 0xeee7d8, gun: false, moustache: 0x3a281b, left: 'belt', right: 'stand' });
}
