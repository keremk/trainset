import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
export const info = { kind: 'person', type: 'staff', name: 'Shinkansen staff', about: 'Dark uniform, white gloves, pointing down the platform', color: 0x26304a, paints: [{ name: 'Trousers', color: 0x232c44 }] };
export default (kit) => person(kit, figure(kit, 'Shinkansen staff'), { style: 'staff', main: 0x26304a, second: 0x232c44, hat: 'cap', prop: 'point', tie: 0x9a3a3a });
