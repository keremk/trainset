import { person } from '../shared/people.js';
export const info = { kind: 'person', name: 'Shinkansen staff', about: 'Dark uniform, white gloves, pointing down the platform', color: 0x26304a, paints: [{ name: 'Trousers', color: 0x26304a }] };
export default (kit) => { const b = kit.batch('Shinkansen staff'); person(kit, b, { style: 'staff', main: 0x26304a, second: 0x26304a, hat: 'cap', prop: 'point', tie: 0x9a3a3a }); };
