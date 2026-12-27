import { tiles } from '../shared/roof.js';
import { home } from '../shared/homes.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'town', name: 'Ochaya tea house', about: 'Red clay walls, fine lattice and reed blinds of the geiko quarter', color: 0x3e2a20, paints: [{ name: 'Clay walls', color: 0x7e4031 }, { name: 'Roof tiles', colors: tiles(0x5d6266) }, { name: 'Curtain', color: 0x7b2f35 }] };
export default (kit) => home(kit, joined(kit, 'Ochaya tea house'), 'machiya-tea');
