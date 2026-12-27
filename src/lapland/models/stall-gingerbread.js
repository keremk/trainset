import { stall } from '../shared/stall.js';
export const info = { kind: 'building', type: 'town', name: 'Gingerbread stall', about: 'Iced gingerbread hearts and trays of biscuits', color: 0x2f5140, paints: [{ name: 'Wood', color: 0x9a6b42 }] };
export default (kit) => stall(kit, { sign: 'PIPARIT', goods: 'gingerbread', seed: 4, roof: 0x2f5140, wood: 0x9a6b42, cloth: 0x2f6a45, coat: 0x8a2a24 });
