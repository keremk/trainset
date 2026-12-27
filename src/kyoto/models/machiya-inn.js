import { tiles } from '../shared/roof.js';
import { home } from '../shared/homes.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'town', name: 'Ryokan inn', about: 'Wide timber inn with an upper gallery and white entrance curtain', color: 0x573a27, paints: [{ name: 'Clay walls', color: 0xddd2ba }, { name: 'Roof tiles', colors: tiles(0x4f555a) }, { name: 'Curtain', color: 0xeee7d6 }] };
export default (kit) => home(kit, joined(kit, 'Ryokan inn'), 'machiya-inn');
