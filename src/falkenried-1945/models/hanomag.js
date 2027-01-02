import { facing, hanomag } from '../shared/trucks.js';
export const info = { kind: 'building', footprint: [2.35, 6.175], type: 'wagon', name: 'Sd.Kfz. 251 half-track', about: 'German armoured half-track with infantry', color: 0xa28f5e };
export default function (kit) { const b = kit.batch('Hanomag'); facing(b, () => hanomag(kit, b)); }
