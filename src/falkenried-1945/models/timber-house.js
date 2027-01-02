import { house } from '../shared/ruin.js';
export const info = {
  kind: 'building', footprint: [10.71, 15.174], type: 'home', name: 'Half-timbered house', about: 'Old timber frame with a shell hole through the roof', color: 0xd8cbaa,
  paints: [{ name: 'Roof', color: 0x84452d }],
};
export default function (kit) {
  const b = kit.batch('Timber house');
  house(kit, b, {
    w: 9.5, d: 8.6, floors: 2, fh: 2.9, rise: 5, seed: 5, timber: true, glass: 0.6, color: 0xd8cbaa, roof: 0x84452d, soot: 0.25, bare: -0.08,
    bites: [{ x: -2.2, y: 11.6, z: 2.4, r: 3.1 }], blasts: { right: [{ x: 1.6, y: 2.4, r: 0.9 }] }, chimney: [2.6, -0.6], heaps: [[-3.4, 5.4, 1.63, 1.2, 0.7]],
    sheets: [['front', 2, 1]],
  });
  const f = kit.finish, oak = 0x6a462c, iron = 0x35312b;
  // A projecting timber lintel, little porch and a battered lantern.
  b.box(oak, [1.186,2.966,4.583], [1.972,0.139,0.694], f.boards, [0.173,0,0]);
  b.box(iron, [1.186,3.036,4.603], [2.043,0.062,0.761], f.satin, [0.173,0,0]);
  for (const x of [0.363,2.019]) b.box(oak, [x,2.727,4.517], [0.117,0.661,0.115], f.boards, [0.771,0,0]);
  b.box(iron, [0.171,2.21,4.555], [0.289,0.061,0.312], f.satin);
  b.box(0xe4c591, [0.171,2.062,4.555], [0.184,0.266,0.186], f.glass);
  b.box(iron, [0.171,1.911,4.555], [0.204,0.041,0.208], f.satin);
  b.box(iron, [0.171,2.242,4.382], [0.058,0.068,0.221], f.satin);
  // Weathered boxes under the remaining windows. Just a few spring leaves.
  const r = kit.random(73);
  for (const x of [-3.563, -1.188, 3.563]) {
    const y = x<0 ? 1.026 : 3.926;
    b.box(oak, [x,y,4.523], [1.307,0.186,0.286], f.boards);
    b.box(iron, [x,y+0.091,4.524], [1.164,0.037,0.196], f.matte);
    for (const s of [-1,1]) b.box(iron, [x+s*0.398,y-0.017,4.513], [0.047,0.218,0.339], f.satin);
    for (let j=0; j<9; j++) {
      const px = x-0.537+j*0.133;
      b.stone(j%2 ? 0x60572e : 0x6e7137, [px,y+0.139,4.533], [0.13,0.058,0.081], f.matte, [0.35,r(),r()*1.3]);
      if (j%3===1) b.stone(0x9b4726, [px,y+0.221,4.535], [0.054,0.052,0.057], f.matte);
    }
  }
}
