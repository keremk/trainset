import { person } from '../shared/people.js';
export const info = { kind: 'person', name: 'Maiko with paper umbrella', about: 'Apprentice geisha in a long-sleeved kimono', color: 0x2f4f7f, paints: [{ name: 'Sash', color: 0xd9a43a }] };
export default (kit) => { const b = kit.batch('Maiko with paper umbrella'); person(kit, b, { style: 'kimono', main: 0x2f4f7f, sash: 0xd9a43a, pattern: 0xe7a9bb, powder: true, bun: true, flower: 0xe5829b, prop: 'umbrella', umbrella: 0xb5342e, stride: 0.12 }); };
