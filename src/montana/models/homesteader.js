import { joined } from '../shared/joined.js';
import { lady } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Homesteader in a bonnet',
  about: 'Calico dress, apron and a sunbonnet',
  color: 0x7a6a55,
  paints: [{ name: 'Apron', color: 0xefe8d8 }, { name: 'Bonnet', color: 0xe9dfc8 }],
};
export default (kit) => lady(kit, joined(kit, 'Homesteader in a bonnet'), { dress: 0x7a6a55, trim: 0xe6dcc4, apron: 0xefe8d8, bonnet: 0xe9dfc8, left: 'hip', right: 'down', hair: 0xa06a3a });
