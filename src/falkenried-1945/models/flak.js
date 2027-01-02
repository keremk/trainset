import { facing } from '../shared/trucks.js';
import { flak } from '../shared/guns.js';
export const info = { kind: 'building', footprint: [6.25, 9.305], type: 'wagon', name: '88 mm Flak gun', about: 'On its cross mount, turning slowly', color: 0xa28f5e };
export default function (kit) { const b = kit.batch('Flak'); facing(b, () => flak(kit, b)); }
