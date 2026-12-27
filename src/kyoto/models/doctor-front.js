import { car, doctor } from '../shared/shinkansen.js';
export const info = { kind: 'locomotive', type: 'unit', sound: 'express', name: 'Doctor Yellow', about: 'Yellow track inspection train. Seeing it brings luck', color: 0xe9b21c, paints: [{ name: 'Stripe', color: 0x20479a }], length: 25, pivots: 16.6, axles: 4, axleSpan: 2.5, wheel: 0.43, cab: [4.6, 2.9, 0, 0], headlight: 9, number: '923-1' };
export default (kit) => car(kit, kit.batch('Doctor Yellow'), { ...doctor, L: 25, nose: 't700', bogie: 8.3, number: '923-1' });
