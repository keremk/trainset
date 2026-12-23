import { person } from '../shared/people.js';
export const info = { kind: 'person', name: 'Traveller with a suitcase', about: 'Rolling suitcase and a long spring coat', color: 0xc2a27c, paints: [{ name: 'Trousers', color: 0x39414d }] };
export default (kit) => { const b = kit.batch('Traveller with a suitcase'); person(kit, b, { main: 0xc2a27c, second: 0x39414d, long: true, prop: 'suitcase', locks: true, stride: 0.17 }); };
