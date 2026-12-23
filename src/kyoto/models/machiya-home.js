import { home } from '../shared/homes.js';
export const info = { kind: 'building', name: 'Townhouse', about: 'Quiet home with timber lattice, clay slit windows and potted plants', color: 0x4a3122, paints: [{ name: 'Clay walls', color: 0xb98f55 }, { name: 'Roof tiles', color: 0x5a6063 }] };
export default (kit) => home(kit, kit.batch('Townhouse'), 'machiya-home');
