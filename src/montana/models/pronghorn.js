import { centered, joined } from '../shared/joined.js';
import { pronghorn } from '../shared/animals.js';
export const info = {
  kind: 'person', type: 'animal',
  name: 'Pronghorn',
  about: 'Black horns, and always ready to run',
  color: 0xb0804a,
  paints: [{ name: 'Belly', color: 0xf0e8d8 }],
};
export default (kit) => centered(joined(kit, 'Pronghorn'), (b) => pronghorn(kit, b), 0.15);
