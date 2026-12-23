import { person } from '../shared/people.js';
export const info = { kind: 'person', name: 'Tour guide', about: 'Yellow flag held high for the group', color: 0x4d7a8a, paints: [{ name: 'Trousers', color: 0x2f3640 }] };
export default (kit) => { const b = kit.batch('Tour guide'); person(kit, b, { style: 'suit', main: 0x4d7a8a, second: 0x2f3640, prop: 'flag', bun: true, tie: 0xe2b23a }); };
