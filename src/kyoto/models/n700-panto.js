import { car, n700 } from '../shared/shinkansen.js';
export const info = { kind: 'wagon', type: 'unit', name: 'Shinkansen N700S power car', about: 'Middle car with pantograph and noise shields', color: 0xf1f2ee, paints: [{ name: 'Stripe', color: 0x1f4fa3 }], length: 24, pivots: 16.6, axles: 4, axleSpan: 2.5, wheel: 0.43 };
export default (kit) => car(kit, kit.batch('Shinkansen N700S power car'), { ...n700, bogie: 8.3, panto: true, roofGear: false, number: '785-5' });
