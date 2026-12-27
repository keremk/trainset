import { tender } from '../shared/engines.js';
export const info = {
  kind: 'wagon', type: 'service', name: 'Coal tender', about: 'Eight wheels, 4,000 gallons of water and eight tons of coal', color: 0x24272a,
  paints: [{ name: 'Lining', color: 0xd2ab55 }],
  length: 7.4, pivots: 3.9, axles: 4, axleSpan: 1.45, wheel: 0.42, cab: [2.6, 3.2, 0, 0],
};
export default function (kit) {
  tender(kit);
}
