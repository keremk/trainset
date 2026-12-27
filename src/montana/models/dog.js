import { joined } from '../shared/joined.js';
import { dog } from '../shared/animals.js';
export const info = {
  kind: 'person', type: 'animal',
  name: 'Dog',
  about: 'Knows everyone in town',
  color: 0x8a6a42,
  paints: [{ name: 'Ears', color: 0x4a3522 }],
};
export default (kit) => dog(kit, joined(kit, 'Dog'));
