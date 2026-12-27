import { centered, joined } from '../shared/joined.js';
import { steer } from '../shared/animals.js';
export const info = {
  kind: 'person', type: 'animal',
  name: 'Hereford',
  about: 'White face, wide horns and a watchful eye',
  color: 0x7c3f22,
  paints: [{ name: 'Face', color: 0xe9dfcd }],
};
export default (kit) => centered(joined(kit, 'Hereford'), (b) => steer(kit, b, { coat: 0x7c3f22, face: 0xe9dfcd }), 0.26);
