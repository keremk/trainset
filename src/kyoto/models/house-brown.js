import { home } from '../shared/homes.js';
export const info = { kind: 'building', name: 'Garden house', about: 'Older house with a glazed tile roof and potted plants', color: 0xc9b28c, paints: [{ name: 'Lower walls', color: 0x7c614a }, { name: 'Roof', color: 0x4c5a60 }] };
export default (kit) => home(kit, kit.batch('Garden house'), 'house-brown');
