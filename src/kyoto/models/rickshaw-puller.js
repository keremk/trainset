import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
export const info = { kind: 'person', type: 'local', name: 'Rickshaw puller', about: 'Indigo jacket and straw hat, waiting for the next guests', color: 0x22305a, paints: [{ name: 'Trousers', color: 0x2b2d33 }, { name: 'Straw hat', color: 0xcbb27a }] };
export default (kit) => person(kit, figure(kit, 'Rickshaw puller'), { main: 0x22305a, second: 0x2b2d33, hat: 'straw', stride: 0.22, lean: 0.08 });
