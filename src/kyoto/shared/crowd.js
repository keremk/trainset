// The people of the scene: the models in models/, in clothes that differ from one to the next.
import { joined } from './joined.js';
import { skins } from './skin.js';
const kimono = [[0xd9a0ae, 0x7d8f5a], [0x8fa6b8, 0xc9566a], [0xcdbf9a, 0x8a3f4a], [0x9b86a8, 0xe0c070], [0xb7c4a4, 0x9a4a56], [0xe4d2c4, 0x5a6f8f], [0x6f8f94, 0xe2a7a0]];
const robes = [0x3d4650, 0x5b5146, 0x4a5a52], hairs = [0x6a4a2e, 0x1d1815, 0xb08a52];
const coats = [0xc2a27c, 0x6b7c8c, 0x8a4f45, 0x4f6257, 0xd6cdb9, 0x37425a, 0xb98a92, 0x9aa7a0], legs = [0x39414d, 0x2b2d33, 0x8c7f68, 0x55606e, 0x3c4a66], bags = [0x8a4a32, 0x3b5a4a, 0x2f3a52, 0xb0843c], cases = [0x9db4bd, 0xb84a42, 0x2f343a, 0xd0b26a, 0x5f7f6a];
const dresses = [0xb86f5c, 0x7f94b0, 0xd9b9a0, 0x6f8a6a], tops = [0xe7e1d2, 0x6f8aa6, 0xc77f73, 0x8aa07c, 0x3f4a5e, 0xd9b76a];
const day = (k) => [coats[(k * 3) % 8], { Trousers: legs[k % 5], Backpack: bags[k % 4], Hair: hairs[k % 3] }];
// Each kind is a model, its main color and the colors of its other parts. "k" picks them.
const kinds = {
  maiko: (k) => ['maiko', [0x2f4f7f, 0x8a2f4a, 0x2f6b5f][k % 3], { 'Paper umbrella': [0xb5342e, 0x5b3f7a, 0xc9823a][k % 3] }],
  lady: (k) => ['kimono-lady', kimono[k % 7][0], { Sash: kimono[k % 7][1] }],
  robe: (k) => ['kimono-man', robes[k % 3], {}],
  couple: (k) => ['kimono-pair', kimono[k % 7][0], { 'His robe': robes[k % 3], Sash: kimono[k % 7][1] }],
  visitor: (k) => ['tourist', ...day(k)],
  tripper: (k) => ['day-tripper', ...day(k)],
  walker: (k) => ['passer-by', coats[(k * 5 + 1) % 8], { Trousers: legs[(k * 2) % 5], Hair: k % 4 === 3 ? 0x8f8c88 : 0x1d1815 }],
  dress: (k) => ['spring-dress', dresses[k % 4], { Hair: hairs[(k + 1) % 3] }],
  family: (k) => ['family', [...dresses, 0x6b7c8c, 0xd6cdb9][k % 6], { Child: [0xe2b23a, 0x5f8fb0, 0xc9566a][k % 3] }],
  office: (k) => ['commuter', [0x3a4252, 0x2b2e33, 0x4d4a45][k % 3], { Trousers: [0x2f3542, 0x2b2e33, 0x3d3a36][k % 3], Tie: [0x8a2f36, 0x35557a, 0x4f6b4a][k % 3] }],
  traveller: (k) => ['traveller', coats[(k * 3 + 2) % 8], { Trousers: legs[k % 5], Suitcase: cases[k % 5], Hair: hairs[(k + 1) % 3] }],
  student: (k) => ['phone-girl', 0x2b3550, { Backpack: [0x7a3b36, 0x2b2d33][k % 2] }],
  staff: () => ['conductor', 0x26304a, {}],
  monk: () => ['monk', 0x4b4552, {}],
  guide: () => ['guide', 0x4d7a8a, {}],
  puller: () => ['rickshaw-puller', 0x22305a, {}],
  farmer: (k) => ['farmer', [0x6f7f92, 0x9a8f78][k % 2], {}],
  river: (k) => ['river-couple', tops[(k * 5) % 6], { 'Second shirt': tops[(k * 5 + 2 + (k % 3)) % 6], Trousers: legs[(k * 3) % 5] }],
};
let count = 0;
// Puts one of them on the table, where the owner can pick them up later. "where" is what kit.put takes.
export function stand(kit, kind, where, k = count++) {
  const [model, color, paints] = kinds[kind](k);
  kit.put(model, { color, paints, ...where });
}
export function crowd(kit, list) { for (const [kind, x, z, turn, y] of list) stand(kit, kind, { x, z, turn, ...(y === undefined ? {} : { y }) }); }
// Two figures side by side
export const pair = (one, two, x, z, turn, gap = 0.72, y = undefined) => [[one, x, z, turn, y], [two, x + Math.cos(turn) * gap, z - Math.sin(turn) * gap, turn + 0.12, y]];
// Draws a figure in one go: what it holds is too small for the grain of wood and cloth.
export const figure = (kit, name) => { const S = skins(kit); return joined(kit, name, [S.wood, S.cloth, S.gold]); };
