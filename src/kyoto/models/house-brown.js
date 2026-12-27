import { tiles } from '../shared/roof.js';
import { home } from '../shared/homes.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'home', name: 'Garden house', about: 'Older house with a glazed tile roof and potted plants', color: 0xc9b28c, paints: [{ name: 'Lower walls', color: 0x7c614a }, { name: 'Roof', colors: tiles(0x4c5a60) }, { name: 'Car', color: 0xb9463a }] };
export default (kit) => home(kit, joined(kit, 'Garden house'), 'house-brown');
