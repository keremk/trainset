import { car, doctor } from '../shared/shinkansen.js';
export const info = { kind: 'wagon', type: 'unit', name: 'Doctor Yellow test car', about: 'Overhead line test car with pantograph and camera dome', color: 0xe9b21c, paints: [{ name: 'Stripe', color: 0x20479a }], length: 24, pivots: 16.6, axles: 4, axleSpan: 2.5, wheel: 0.43 };
export default (kit) => car(kit, kit.batch('Doctor Yellow test car'), { ...doctor, bogie: 8.3, panto: true, roofGear: false, number: '923-5' });
