import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
export const info = { kind: 'person', type: 'local', name: 'Tea farmer', about: 'Straw hat, bent over the rows in the field', color: 0x6f7f92, paints: [{ name: 'Trousers', color: 0x4a4f45 }, { name: 'Straw hat', color: 0xcbb27a }] };
export default (kit) => person(kit, figure(kit, 'Tea farmer'), { main: 0x6f7f92, second: 0x4a4f45, hat: 'straw', lean: 0.32, prop: 'pick' });
