import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
export const info = { kind: 'person', type: 'local', name: 'Mother and child', about: 'The child points at the train', color: 0xb86f5c, paints: [{ name: 'Child', color: 0xe2b23a }] };
export default (kit) => {
  const b = figure(kit, 'Mother and child');
  person(kit, b, { style: 'dress', main: 0xb86f5c, socks: 0xe8bf9c, locks: true, prop: 'child', walk: true });
  b.stamp([0.46, 0, 0.06], [0, 0.2, 0], [0.62, 0.62, 0.62], () => person(kit, b, { main: 0xe2b23a, second: 0x3f5a7a, prop: 'point', hat: 'sun', hatColor: 0xe2b23a, bag: 0xb5342e, walk: true }));
};
