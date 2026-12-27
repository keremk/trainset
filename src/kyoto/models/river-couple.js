import { couple } from '../shared/street.js';
import { figure } from '../shared/crowd.js';
export const info = { kind: 'person', type: 'local', name: 'Couple by the river', about: 'Sitting side by side at the water', color: 0xc77f73, paints: [{ name: 'Second shirt', color: 0x6f8aa6 }, { name: 'Trousers', color: 0x35415a }] };
export default (kit) => couple(kit, figure(kit, 'Couple by the river'), { left: 0xc77f73, right: 0x6f8aa6, legs: 0x35415a });
