import { tiles } from '../shared/roof.js';
import { home } from '../shared/homes.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'home', name: 'Townhouse', about: 'Quiet home with timber lattice, clay slit windows and potted plants', color: 0x4a3122, paints: [{ name: 'Clay walls', color: 0xb98f55 }, { name: 'Roof tiles', colors: tiles(0x5a6063) }, { name: 'Curtain', color: 0x54636b }] };
export default (kit) => home(kit, joined(kit, 'Townhouse'), 'machiya-home');
