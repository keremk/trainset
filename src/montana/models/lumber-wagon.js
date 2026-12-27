import { centered, joined } from '../shared/joined.js';
import { buckboard } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Lumber wagon',
  about: 'Fresh pine boards for a new barn',
  color: 0x6d4a30,
  paints: [{ name: 'Wheels', color: 0x8a4a2a }],
};
export default (kit) => centered(joined(kit, 'Lumber wagon'), (b) => buckboard(kit, b, { cargo: 'lumber', color: 0x6d4a30, wheels: 0x8a4a2a, single: false, driver: null, step: 0 }), 0.98);
