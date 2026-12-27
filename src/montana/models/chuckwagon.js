import { centered, joined } from '../shared/joined.js';
import { covered } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Chuckwagon',
  about: 'Drawers, pots and a folding table for the trail',
  color: 0x5a5f4a,
  paints: [{ name: 'Canvas', color: 0xe6dcc4 }, { name: 'Wheels', color: 0x8a3b26 }],
};
export default (kit) => centered(joined(kit, 'Chuckwagon'), (b) => covered(kit, b, { chuck: true, horses: false, color: 0x5a5f4a }), 0.73);
