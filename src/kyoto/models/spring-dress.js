import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
export const info = { kind: 'person', type: 'local', name: 'Woman in a spring dress', about: 'Enjoying the first warm day of the year', color: 0x7f94b0, paints: [{ name: 'Hair', color: 0x1d1815 }] };
export default (kit) => person(kit, figure(kit, 'Woman in a spring dress'), { style: 'dress', main: 0x7f94b0, socks: 0xe8bf9c, locks: true, walk: true });
