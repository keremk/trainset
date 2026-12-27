import { tiles } from '../shared/roof.js';
import { home } from '../shared/homes.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'town', name: 'Pottery shop', about: 'Shelves of blue and white Kiyomizu ware under a tiled pent roof', color: 0x4b352a, paints: [{ name: 'Clay walls', color: 0xe4dcc8 }, { name: 'Roof tiles', colors: tiles(0x646a6d) }, { name: 'Curtain', color: 0x2c3f63 }] };
export default (kit) => home(kit, joined(kit, 'Pottery shop'), 'machiya-pottery');
