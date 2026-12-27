import { stall } from '../shared/stall.js';
export const info = { kind: 'building', type: 'town', name: 'Mulled wine stall', about: 'Copper kettles of hot glögi and rows of mugs', color: 0x7d241e, paints: [{ name: 'Wood', color: 0x8d5e39 }] };
export default (kit) => stall(kit, { sign: 'GLÖGI', goods: 'drinks', seed: 3 });
