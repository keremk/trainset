import { stall } from '../shared/stall.js';
export const info = { kind: 'building', type: 'town', name: 'Candle stall', about: 'Burning candles and hand-blown baubles', color: 0x3d4148, paints: [{ name: 'Wood', color: 0x84583a }] };
export default (kit) => stall(kit, { sign: 'KYNTTILÄT', goods: 'candles', seed: 7, roof: 0x3d4148, wood: 0x84583a, cloth: 0xb8862f, coat: 0x6d3148 });
