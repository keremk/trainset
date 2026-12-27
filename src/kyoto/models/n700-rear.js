import { car, n700 } from '../shared/shinkansen.js';
export const info = { kind: 'wagon', type: 'unit', name: 'Shinkansen N700S tail', about: 'Trailing cab car with red tail lamps', color: 0xf1f2ee, paints: [{ name: 'Stripe', color: 0x1f4fa3 }], length: 26, pivots: 16.6, axles: 4, axleSpan: 2.5, wheel: 0.43 };
export default (kit) => car(kit, kit.batch('Shinkansen N700S tail'), { ...n700, L: 26, nose: 'n700', bogie: 8.3, dir: -1, number: '744-1' });
