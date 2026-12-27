import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
import { tone } from '../shared/skin.js';
export const info = { kind: 'person', type: 'local', name: 'Man in kimono', about: 'Dark robe with a narrow sash, out to see the blossom', color: 0x4a5a52, shades: [tone(0x4a5a52, 0x000000, 0.28)], paints: [{ name: 'Sash', color: 0xb9ad94 }] };
export default (kit) => person(kit, figure(kit, 'Man in kimono'), { style: 'kimono', long: true, main: 0x4a5a52, sash: 0xb9ad94, walk: true });
