import { car, doctor } from '../shared/shinkansen.js';
export const info = { kind: 'wagon', type: 'unit', name: 'Doctor Yellow tail', about: 'Trailing cab car of the inspection train', color: 0xe9b21c, paints: [{ name: 'Stripe', color: 0x20479a }], length: 25, pivots: 16.6, axles: 4, axleSpan: 2.5, wheel: 0.43 };
export default (kit) => car(kit, kit.batch('Doctor Yellow tail'), { ...doctor, L: 25, nose: 't700', bogie: 8.3, dir: -1, number: '923-7' });
