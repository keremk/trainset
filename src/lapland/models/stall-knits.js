import { stall } from '../shared/stall.js';
export const info = { kind: 'building', type: 'town', name: 'Knitwear stall', about: 'Lapland mittens, blankets and balls of wool', color: 0x6b2a22, paints: [{ name: 'Wood', color: 0xa27448 }] };
export default (kit) => stall(kit, { sign: 'VILLATUOTTEET', goods: 'knits', seed: 6, roof: 0x6b2a22, wood: 0xa27448, cloth: 0xa3241d, coat: 0x34506b });
