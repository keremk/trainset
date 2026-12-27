import { centered, joined } from '../shared/joined.js';
import { buckboard } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Beer wagon',
  about: 'Four full barrels for the saloon',
  color: 0x5a3b28,
  paints: [{ name: 'Wheels', color: 0x8a4a2a }, { name: 'Shirt', color: 0x5d6f86 }],
};
export default (kit) => centered(joined(kit, 'Beer wagon'), (b) => buckboard(kit, b, { cargo: 'barrels', color: 0x5a3b28, wheels: 0x8a4a2a, single: false, coats: [0x9a8f82, 0x8f6a45] }), 1.39);
