import { tiles } from '../shared/roof.js';
import { home } from '../shared/homes.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'home', name: 'Family house', about: 'Two-story house with a balcony, carport and small garden', color: 0xd9d0bd, paints: [{ name: 'Lower walls', color: 0x9a8468 }, { name: 'Roof', colors: tiles(0x50565b) }, { name: 'Car', color: 0xe5e6e2 }] };
export default (kit) => home(kit, joined(kit, 'Family house'), 'house-cream');
