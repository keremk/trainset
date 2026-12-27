import { centered, joined } from '../shared/joined.js';
import { baggageCart } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Baggage cart',
  about: 'Trunks for the next train',
  color: 0x35604f,
  paints: [{ name: 'Wheels', color: 0x9a3226 }],
};
export default (kit) => centered(joined(kit, 'Baggage cart'), (b) => baggageCart(kit, b), 0.45);
