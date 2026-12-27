import { joined } from '../shared/joined.js';
import { lady } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Lady waving goodbye',
  about: 'Her sister leaves on the morning train',
  color: 0xb08a4a,
  paints: [{ name: 'Lace', color: 0xf3ecdb }, { name: 'Hat', color: 0x5a3a2a }],
};
export default (kit) => lady(kit, joined(kit, 'Lady waving goodbye'), { dress: 0xb08a4a, trim: 0xf3ecdb, hat: 0x5a3a2a, left: 'wave', right: 'down', hair: 0x3a2418 });
