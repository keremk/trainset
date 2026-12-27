import { centered, joined } from '../shared/joined.js';
import { pronghorn } from '../shared/animals.js';
export const info = {
  kind: 'person', type: 'animal',
  name: 'Grazing pronghorn',
  about: 'Nibbles the sagebrush and listens for trains',
  color: 0xb0804a,
  paints: [{ name: 'Belly', color: 0xf0e8d8 }],
};
export default (kit) => centered(joined(kit, 'Grazing pronghorn'), (b) => pronghorn(kit, b, { graze: true }), 0.27);
