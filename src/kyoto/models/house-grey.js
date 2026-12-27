import { tiles } from '../shared/roof.js';
import { home } from '../shared/homes.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'home', name: 'Corner house', about: 'Newer house in gray siding with futons airing on the balcony', color: 0xc3c6c4, paints: [{ name: 'Lower walls', color: 0x6f757a }, { name: 'Roof', colors: tiles(0x3f4550) }, { name: 'Car', color: 0x6f8fa6 }] };
export default (kit) => home(kit, joined(kit, 'Corner house'), 'house-grey');
