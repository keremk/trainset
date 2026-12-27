import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
export const info = { kind: 'person', type: 'local', name: 'Tour guide', about: 'Yellow flag held high for the group', color: 0x4d7a8a, paints: [{ name: 'Trousers', color: 0x2f3640 }] };
export default (kit) => person(kit, figure(kit, 'Tour guide'), { style: 'suit', main: 0x4d7a8a, second: 0x2f3640, prop: 'flag', bun: true, tie: 0xe2b23a });
