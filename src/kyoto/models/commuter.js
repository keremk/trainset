import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
export const info = { kind: 'person', type: 'traveler', name: 'Commuter', about: 'On the way to the office', color: 0x3a4252, paints: [{ name: 'Trousers', color: 0x2f3542 }, { name: 'Tie', color: 0x8a2f36 }] };
export default (kit) => person(kit, figure(kit, 'Commuter'), { style: 'suit', main: 0x3a4252, second: 0x2f3542, tie: 0x8a2f36, prop: 'case', walk: true });
