import { home } from '../shared/homes.js';
export const info = { kind: 'building', name: 'Family house', about: 'Two-storey house with a balcony, carport and small garden', color: 0xd9d0bd, paints: [{ name: 'Lower walls', color: 0x9a8468 }, { name: 'Roof', color: 0x50565b }] };
export default (kit) => home(kit, kit.batch('Family house'), 'house-cream');
