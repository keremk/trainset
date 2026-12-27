import { car, n700 } from '../shared/shinkansen.js';
export const info = { kind: 'locomotive', type: 'unit', sound: 'express', name: 'Shinkansen N700S', about: 'Leading car with the long double-wing nose', color: 0xf1f2ee, paints: [{ name: 'Stripe', color: 0x1f4fa3 }], length: 26, pivots: 16.6, axles: 4, axleSpan: 2.5, wheel: 0.43, cab: [4.9, 2.95, 0, 0], headlight: 9.6, number: '743-1' };
export default (kit) => car(kit, kit.batch('Shinkansen N700S'), { ...n700, L: 26, nose: 'n700', bogie: 8.3, number: '743-1' });
