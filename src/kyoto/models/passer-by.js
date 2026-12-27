import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
export const info = { kind: 'person', type: 'local', name: 'Passer-by', about: 'Out for a walk in a light spring jacket', color: 0x6b7c8c, paints: [{ name: 'Trousers', color: 0x39414d }, { name: 'Hair', color: 0x1d1815 }] };
export default (kit) => person(kit, figure(kit, 'Passer-by'), { main: 0x6b7c8c, second: 0x39414d, locks: true, walk: true });
