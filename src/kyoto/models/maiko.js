import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
import { tone } from '../shared/skin.js';
export const info = { kind: 'person', type: 'local', name: 'Maiko with paper umbrella', about: 'Apprentice geisha in a long-sleeved kimono', color: 0x2f4f7f, shades: [tone(0x2f4f7f, 0x000000, 0.28)], paints: [{ name: 'Sash', colors: [0xd9a43a, tone(0xd9a43a, 0xb02a3a, 0.6)] }, { name: 'Paper umbrella', color: 0xb5342e }] };
export default (kit) => person(kit, figure(kit, 'Maiko with paper umbrella'), { style: 'kimono', main: 0x2f4f7f, sash: 0xd9a43a, pattern: 0xe7a9bb, powder: true, bun: true, flower: 0xe5829b, prop: 'umbrella', umbrella: 0xb5342e, walk: true });
