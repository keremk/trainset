import { house } from '../shared/ruin.js';
export const info = {
  kind: 'building', footprint: [12.387, 14.66], type: 'home', name: 'House without a front', about: 'The front lies in the street, so you look into the rooms', color: 0xbfae8a,
  paints: [{ name: 'Roof', color: 0x6d3a28 }],
};
export default function (kit) {
  const b = kit.batch('Collapsed house'), f = kit.finish;
  const { S, Y } = house(kit, b, {
    w: 10.5, d: 9, floors: 3, fh: 2.9, rise: 4.2, seed: 11, glass: 0.3, color: 0xbfae8a, roof: 0x6d3a28, soot: 0.45, bare: 0.02,
    bites: [{ x: -1.2, y: 10.2, z: 6.4, r: 6.6 }, { x: 4.8, y: 12.5, z: -3, r: 3 }], heaps: [[-1, 5.3, 3.4, 1.5, 1.5]], chimney: [3.2, -1.2],
  });
  // A cutaway at full scale. The floor tops sit 3 cm above the joists.
  const oak = 0x68462e, edge = 0x462e1e, brass = 0xbb9759;
  const bedroom = Y+2.931, upper = bedroom+2.9;
  const cupboard = (x, y, z, h, turn, drawers) => b.stamp([x,y,z], turn, () => {
    b.box(edge, [0,h/2,0], [1.328,h,0.509], f.boards);
    for (const y of [0.072,h]) b.box(oak, [0,y,0], [1.421,0.091,0.563], f.boards);
    if (drawers) {
      for (let i=0; i<3; i++) {
        const cy = 0.13+(i+0.5)*(h-0.189)/3;
        b.box(oak, [0,cy,0.277], [1.23,(h-0.211)/3-0.014,0.048], f.boards);
        for (const s of [-1,1]) b.box(brass, [s*0.387,cy,0.321], [0.091,0.036,0.053], f.satin);
      }
    } else for (const s of [-1,1]) {
      b.box(oak, [s*0.316,h/2,0.279], [0.614,h-0.247,0.056], f.boards);
      b.box(edge, [s*0.316,h/2,0.319], [0.461,h-0.412,0.039], f.boards);
      b.box(oak, [s*0.316,h/2,0.344], [0.406,h-0.46,0.032], f.boards);
      b.box(brass, [s*0.072,h*0.461,0.373], [0.047,0.128,0.068], f.satin);
    }
  });
  cupboard(-1.217,bedroom,-3.527,1.89,0.086,false);
  cupboard(-2.801,upper,-3.516,0.968,-0.13,true);
  b.stamp([-3.372,bedroom,-2.576], -0.084, () => {
    b.box(edge, [0,0.363,0], [1.101,0.186,2.073], f.boards);
    for (const s of [-1,1]) {
      const h = s>0 ? 0.751 : 1.181;
      b.box(oak, [0,h*0.677,s], [0.951,h*0.44,0.084], f.boards);
      for (const u of [-1,1]) b.box(oak, [u*0.479,h/2,s], [0.093,h,0.117], f.boards);
    }
    b.round(0xc8beac, [0,0.482,0], [0.981,0.179,1.937], 0.084, f.matte);
    b.round(0xd7d1bb, [0,0.618,-0.734], [0.737,0.139,0.414], 0.062, f.matte);
    b.box(0x677069, [0,0.589,0.234], [1.018,0.071,1.329], f.matte);
    b.box(0x958363, [0,0.633,-0.372], [1.026,0.059,0.214], f.matte);
    b.box(0x677069, [0.502,0.452,0.248], [0.062,0.307,1.312], f.matte, [0,0,0.127]);
  });
  // Small dining table and a chair in the exposed room.
  b.stamp([-2.532,upper,-0.971], 0.341, () => {
    b.box(oak, [0,0.751,0], [1.446,0.079,0.783], f.boards);
    for (const x of [-0.618,0.618]) for (const z of [-0.299,0.299])
      b.box(edge, [x,0.368,z], [0.074,0.737,0.078], f.boards);
    b.box(0xbdb9aa, [0.096,0.804,-0.042], [0.484,0.019,0.344], f.matte, [0,-0.21,0]);
    b.stamp([0.088,0,-0.719], -0.217, () => {
      b.box(oak, [0,0.429,0], [0.477,0.056,0.434], f.boards);
      for (const x of [-0.189,0.189]) {
        b.box(edge, [x,0.454,-0.177], [0.047,0.913,0.048], f.boards);
        b.box(edge, [x,0.206,0.183], [0.047,0.406,0.048], f.boards);
      }
      b.box(oak, [0,0.808,-0.171], [0.423,0.188,0.052], f.boards);
    });
  });
  b.rod(0x3a3633, [3.6,bedroom+2.031,-4], [3.6,upper+0.084,-2.6], 0.05, S.wood, 6);
}
