import { facing, flak } from '../shared/trucks.js';
export const info = { kind: 'building', type: 'wagon', name: '88 mm Flak gun', about: 'On its cross mount, turning slowly', color: 0xa28f5e };
export default function (kit) { const b = kit.batch('Flak'); facing(b, () => flak(kit, b)); }
