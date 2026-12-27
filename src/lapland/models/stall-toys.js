import { stall } from '../shared/stall.js';
export const info = { kind: 'building', type: 'town', name: 'Toy stall', about: 'Nutcrackers, teddy bears and wooden trains', color: 0x2c4468, paints: [{ name: 'Wood', color: 0x7f5231 }] };
export default (kit) => stall(kit, { sign: 'LELUT', goods: 'toys', seed: 5, roof: 0x2c4468, wood: 0x7f5231, cloth: 0x2f5488, coat: 0xb98a3a });
