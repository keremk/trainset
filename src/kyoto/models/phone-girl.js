import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
import { tone } from '../shared/skin.js';
export const info = { kind: 'person', type: 'local', name: 'Student with a phone', about: 'School uniform, eyes on the screen', color: 0x2b3550, paints: [{ name: 'Skirt', color: 0x4a5468 }, { name: 'Backpack', colors: [0x7a3b36, tone(0x7a3b36, 0, 0.3)] }] };
export default (kit) => person(kit, figure(kit, 'Student with a phone'), { style: 'school', main: 0x2b3550, second: 0x4a5468, prop: 'phone', locks: true, bag: 0x7a3b36, size: 0.95, walk: true });
