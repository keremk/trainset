import { tiles } from '../shared/roof.js';
import { home } from '../shared/homes.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'town', name: 'Sweet shop', about: 'Open counter with yatsuhashi, a red bench and a paper parasol', color: 0x5a3a26, paints: [{ name: 'Clay walls', color: 0xc7a26a }, { name: 'Roof tiles', colors: tiles(0x555b60) }, { name: 'Curtain', color: 0xe8dfcb }] };
export default (kit) => home(kit, joined(kit, 'Sweet shop'), 'machiya-sweets');
