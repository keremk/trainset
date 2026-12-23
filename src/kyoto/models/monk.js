import { person } from '../shared/people.js';
export const info = { kind: 'person', name: 'Monk', about: 'Sweeping petals from the temple yard', color: 0x5a4a6e, paints: [{ name: 'Sash', color: 0xc98a3a }] };
export default (kit) => { const b = kit.batch('Monk'); person(kit, b, { style: 'robe', main: 0x4b4552, sash: 0xc98a3a, collar: 0xe9e2d0, hair: 0xd9b090, prop: 'broom' }); };
