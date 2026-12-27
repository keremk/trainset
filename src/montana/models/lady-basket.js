import { joined } from '../shared/joined.js';
import { lady } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Lady with a basket',
  about: 'Straight from the store with apples and corn',
  color: 0x3f5f78,
  paints: [{ name: 'Lace', color: 0xe9dfc8 }, { name: 'Hat', color: 0x5c4a38 }],
};
export default (kit) => lady(kit, joined(kit, 'Lady with a basket'), { dress: 0x3f5f78, trim: 0xe9dfc8, hat: 0x5c4a38, left: 'basket', right: 'down' });
