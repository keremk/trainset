import { person } from '../shared/people.js';
export const info = { kind: 'person', name: 'Student with a phone', about: 'Waiting, eyes on the screen', color: 0x2b3550, paints: [{ name: 'Skirt', color: 0x4a5468 }] };
export default (kit) => { const b = kit.batch('Student with a phone'); person(kit, b, { style: 'school', main: 0x2b3550, second: 0x4a5468, prop: 'phone', locks: true, bag: 0x7a3b36, size: 0.95 }); };
