import { home } from '../shared/homes.js';
export const info = { kind: 'building', name: 'Pottery shop', about: 'Shelves of blue and white Kiyomizu ware under a tiled pent roof', color: 0x4b352a, paints: [{ name: 'Clay walls', color: 0xe4dcc8 }, { name: 'Roof tiles', color: 0x646a6d }] };
export default (kit) => home(kit, kit.batch('Pottery shop'), 'machiya-pottery');
