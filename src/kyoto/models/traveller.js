import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
export const info = { kind: 'person', type: 'traveler', name: 'Traveler with a suitcase', about: 'Rolling suitcase and a long spring coat', color: 0xc2a27c, paints: [{ name: 'Trousers', color: 0x39414d }, { name: 'Suitcase', color: 0x9db4bd }, { name: 'Hair', color: 0x1d1815 }] };
export default (kit) => person(kit, figure(kit, 'Traveler with a suitcase'), { main: 0xc2a27c, second: 0x39414d, long: true, prop: 'suitcase', caseColor: 0x9db4bd, locks: true, stride: 0.12 });
