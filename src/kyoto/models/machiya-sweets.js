import { home } from '../shared/homes.js';
export const info = { kind: 'building', name: 'Sweet shop', about: 'Open counter with yatsuhashi, a red bench and a paper parasol', color: 0x5a3a26, paints: [{ name: 'Clay walls', color: 0xc7a26a }, { name: 'Roof tiles', color: 0x555b60 }] };
export default (kit) => home(kit, kit.batch('Sweet shop'), 'machiya-sweets');
