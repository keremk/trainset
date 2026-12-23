import { home } from '../shared/homes.js';
export const info = { kind: 'building', name: 'Corner house', about: 'Newer house in grey siding with futons airing on the balcony', color: 0xc3c6c4, paints: [{ name: 'Lower walls', color: 0x6f757a }, { name: 'Roof', color: 0x3f4550 }] };
export default (kit) => home(kit, kit.batch('Corner house'), 'house-grey');
