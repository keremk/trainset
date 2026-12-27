import { centered, joined } from '../shared/joined.js';
import { horse } from '../shared/animals.js';
export const info = {
  kind: 'person', type: 'animal',
  name: 'Saddle horse',
  about: 'Stock saddle and wool blanket, ready to ride',
  color: 0x6b3f22,
  paints: [{ name: 'Mane', color: 0x20160f }, { name: 'Blanket', color: 0x9c2f26 }, { name: 'Socks', color: 0xd8cfbd }],
};
export default (kit) => centered(joined(kit, 'Saddle horse'), (b) => horse(kit, b, { coat: 0x6b3f22, mane: 0x20160f, blanket: 0x9c2f26, socks: 0xd8cfbd, blaze: 0xeee6d6 }), 0.2);
