import { centered, joined } from '../shared/joined.js';
import { horse } from '../shared/animals.js';
export const info = {
  kind: 'person', type: 'animal',
  name: 'Grazing horse',
  about: 'Head down in the buffalo grass',
  color: 0x54331f,
  paints: [{ name: 'Mane', color: 0x20160f }],
};
export default (kit) => centered(joined(kit, 'Grazing horse'), (b) => horse(kit, b, { coat: 0x54331f, mane: 0x20160f, graze: true, saddle: false, blaze: 0xeee6d6 }), 0.17);
