import { centered, joined } from '../shared/joined.js';
import { covered } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Covered wagon',
  about: 'A family’s whole household under one canvas',
  color: 0x5f7272,
  paints: [{ name: 'Canvas', color: 0xe6dcc4 }, { name: 'Wheels', color: 0x8a3b26 }],
};
export default (kit) => centered(joined(kit, 'Covered wagon'), (b) => covered(kit, b), 1.63);
