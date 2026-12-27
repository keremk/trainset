import { centered, joined } from '../shared/joined.js';
import { horse } from '../shared/animals.js';
export const info = {
  kind: 'person', type: 'animal',
  name: 'Horse',
  about: 'Looks around the pasture',
  color: 0x9a8f82,
  paints: [{ name: 'Mane', color: 0x20160f }],
};
export default (kit) => centered(joined(kit, 'Horse'), (b) => horse(kit, b, { coat: 0x9a8f82, mane: 0x20160f, saddle: false }), 0.2);
