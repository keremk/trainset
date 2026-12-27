import { joined } from '../shared/joined.js';
import { child } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Girl in a summer dress',
  about: 'Waves at every train',
  color: 0xb5785c,
  paints: [{ name: 'Hair', color: 0x8a5a30 }],
};
export default (kit) => child(kit, joined(kit, 'Girl in a summer dress'), { girl: true, color: 0xb5785c, hair: 0x8a5a30 });
