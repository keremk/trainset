import { person } from '../shared/people.js';
export const info = { kind: 'person', name: 'Commuter', about: 'On the way to the office', color: 0x3a4252, paints: [{ name: 'Trousers', color: 0x2f3542 }] };
export default (kit) => { const b = kit.batch('Commuter'); person(kit, b, { style: 'suit', main: 0x3a4252, second: 0x2f3542, prop: 'case', stride: 0.2 }); };
