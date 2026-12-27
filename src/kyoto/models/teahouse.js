import { tiles } from '../shared/roof.js';
import { teahouse } from '../shared/riverside.js';
export const info = { kind: 'building', type: 'town', name: 'Riverside tea house', about: 'Paper doors, reed blinds and a round moon window', color: 0x503626, paints: [{ name: 'Clay walls', color: 0xc7a366 }, { name: 'Roof tiles', colors: tiles(0x5d6266) }] };
export default (kit) => teahouse(kit, kit.batch('Tea house'));
