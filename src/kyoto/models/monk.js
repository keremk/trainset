import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
import { tone } from '../shared/skin.js';
export const info = { kind: 'person', type: 'local', name: 'Monk', about: 'Sweeping petals from the temple yard', color: 0x4b4552, shades: [tone(0x4b4552, 0x000000, 0.28)], paints: [{ name: 'Sash', color: 0xc98a3a }] };
export default (kit) => person(kit, figure(kit, 'Monk'), { style: 'robe', main: 0x4b4552, sash: 0xc98a3a, collar: 0xe9e2d0, hair: 0xd9b090, prop: 'broom', sweep: true });
