// The people of the scene, in clothes that differ from one to the next.
import { person } from './people.js';
const kimono = [[0xd9a0ae, 0x7d8f5a], [0x8fa6b8, 0xc9566a], [0xcdbf9a, 0x8a3f4a], [0x9b86a8, 0xe0c070], [0xb7c4a4, 0x9a4a56], [0xe4d2c4, 0x5a6f8f], [0x6f8f94, 0xe2a7a0]];
const coats = [0xc2a27c, 0x6b7c8c, 0x8a4f45, 0x4f6257, 0xd6cdb9, 0x37425a, 0xb98a92, 0x9aa7a0], legs = [0x39414d, 0x2b2d33, 0x8c7f68, 0x55606e, 0x3c4a66], bags = [0x8a4a32, 0x3b5a4a, 0x2f3a52, 0xb0843c], cases = [0x9db4bd, 0xb84a42, 0x2f343a, 0xd0b26a, 0x5f7f6a];
const kinds = {
  maiko: (k) => ({ style: 'kimono', main: [0x2f4f7f, 0x8a2f4a, 0x2f6b5f][k % 3], sash: 0xd9a43a, pattern: 0xe7a9bb, powder: true, bun: true, flower: 0xe5829b, prop: 'umbrella', umbrella: [0xb5342e, 0x5b3f7a, 0xc9823a][k % 3], stride: 0.12 }),
  lady: (k) => ({ style: 'kimono', main: kimono[k % 7][0], sash: kimono[k % 7][1], pattern: 0xfaf0f0, bun: true, flower: 0xf3e6ea, purse: 0xb5563c, prop: k % 3 === 2 ? 'fan' : undefined }),
  robe: (k) => ({ style: 'kimono', long: true, main: [0x3d4650, 0x5b5146, 0x4a5a52][k % 3], sash: 0xb9ad94, stride: 0.16 }),
  visitor: (k) => ({ main: coats[(k * 3) % 8], second: legs[k % 5], prop: 'camera', bag: bags[k % 4], hat: k % 2 ? 'sun' : undefined, hair: [0x6a4a2e, 0x1d1815, 0xb08a52][k % 3], shoes: 0xd8d4ca }),
  walker: (k) => ({ main: coats[(k * 5 + 1) % 8], second: legs[(k * 2) % 5], bag: k % 3 ? undefined : bags[k % 4], locks: k % 2 === 0, stride: 0.2, hair: k % 4 === 3 ? 0x8f8c88 : 0x1d1815 }),
  dress: (k) => ({ style: 'dress', main: [0xb86f5c, 0x7f94b0, 0xd9b9a0, 0x6f8a6a][k % 4], socks: 0xe8bf9c, locks: true, stride: 0.14, prop: k % 2 ? 'phone' : undefined }),
  office: (k) => ({ style: 'suit', main: [0x3a4252, 0x2b2e33, 0x4d4a45][k % 3], second: [0x2f3542, 0x2b2e33, 0x3d3a36][k % 3], prop: ['case', 'phone', 'case'][k % 3], stride: 0.18, tie: [0x8a2f36, 0x35557a, 0x4f6b4a][k % 3] }),
  traveller: (k) => ({ main: coats[(k * 3 + 2) % 8], second: legs[k % 5], long: k % 2 === 0, prop: 'suitcase', caseColor: cases[k % 5], locks: k % 2 === 0, stride: 0.17 }),
  student: (k) => ({ style: 'school', main: 0x2b3550, second: 0x4a5468, prop: k % 2 ? 'phone' : undefined, locks: true, bag: [0x7a3b36, 0x2b2d33][k % 2], size: 0.95, stride: 0.13 }),
  staff: () => ({ style: 'staff', main: 0x26304a, second: 0x26304a, hat: 'cap', prop: 'point', tie: 0x9a3a3a }),
  monk: () => ({ style: 'robe', main: 0x4b4552, sash: 0xc98a3a, collar: 0xe9e2d0, hair: 0xd9b090, prop: 'broom' }),
  guide: () => ({ style: 'suit', main: 0x4d7a8a, second: 0x2f3640, prop: 'flag', bun: true, tie: 0xe2b23a }),
  puller: () => ({ main: 0x22305a, second: 0x2b2d33, hat: 'straw', stride: 0.3, lean: 0.08 }),
  farmer: (k) => ({ main: [0x6f7f92, 0x9a8f78][k % 2], second: 0x4a4f45, hat: 'straw', lean: 0.32, prop: 'phone' }),
  child: (k) => ({ main: [0xe2b23a, 0x5f8fb0, 0xc9566a][k % 3], second: 0x3f5a7a, prop: 'point', hat: 'sun', hatColor: 0xe2b23a, bag: 0xb5342e, size: 0.62 }),
};
let count = 0;
// What someone of this kind wears. "k" picks the colors.
export const dressed = (kind, k) => kinds[kind](k);
export function crowd(kit, b, list) { for (const [kind, x, y, z, turn] of list) { const k = count++; b.stamp([x, y, z], [0, turn, 0], [1, 1, 1], () => person(kit, b, kinds[kind](k))); } }
// "Mother and child" and "couple" as two figures side by side
export const pair = (one, two, x, y, z, turn, gap = 0.62) => [[one, x, y, z, turn], [two, x + Math.cos(turn) * gap, y, z - Math.sin(turn) * gap, turn + 0.12]];
