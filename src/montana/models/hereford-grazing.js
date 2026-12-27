import { centered, joined } from '../shared/joined.js';
import { steer } from '../shared/animals.js';
export const info = {
  kind: 'person', type: 'animal',
  name: 'Grazing Hereford',
  about: 'Looks up from the grass when a train comes by',
  color: 0x7c3f22,
  paints: [{ name: 'Face', color: 0xe9dfcd }],
};
export default (kit) => centered(joined(kit, 'Grazing Hereford'), (b) => steer(kit, b, { coat: 0x7c3f22, face: 0xe9dfcd, graze: true }), 0.2);
