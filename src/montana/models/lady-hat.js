import { joined } from '../shared/joined.js';
import { lady } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Lady in a feathered hat',
  about: 'Sunday dress, folded hands and a hat from Chicago',
  color: 0x4a5f78,
  paints: [{ name: 'Lace', color: 0xf3ecdb }, { name: 'Hat', color: 0xd9c08a }, { name: 'Feathers', color: 0xf0e6d2 }],
};
export default (kit) => lady(kit, joined(kit, 'Lady in a feathered hat'), { dress: 0x4a5f78, trim: 0xf3ecdb, hat: 0xd9c08a, plume: 0xf0e6d2, left: 'clasp', right: 'clasp' });
