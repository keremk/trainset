import { home } from '../shared/homes.js';
export const info = { kind: 'building', name: 'Ochaya tea house', about: 'Red clay walls, fine lattice and reed blinds of the geiko quarter', color: 0x3e2a20, paints: [{ name: 'Clay walls', color: 0x7e4031 }, { name: 'Roof tiles', color: 0x5d6266 }] };
export default (kit) => home(kit, kit.batch('Ochaya tea house'), 'machiya-tea');
