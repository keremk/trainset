import { house, rubble } from '../shared/ruin.js';
import { clock, pendant } from '../shared/ornament.js';
import { sandbags, PI, O, ONE, profile } from '../shared/shapes.js';
export const info = {
  kind: 'building', footprint: [25.105, 20.395], type: 'town', name: 'Falkenried town hall', about: 'Stepped gable, balcony and a wing torn open by a bomb', color: 0xb58a63,
  paints: [{ name: 'Roof', color: 0x6b3a2a }],
};
export default function (kit) {
  const b = kit.batch('Town hall'), f = kit.finish, stone = 0xa39a86;
  const { S, Y, H } = house(kit, b, {
    w: 21, d: 12, entrance: 9, floors: 3, fh: 3.5, rise: 6.4, seed: 14, color: 0xb58a63, roof: 0x6b3a2a, trim: stone, shutters: null, glass: 0.45, soot: 0.5, bare: -0.03,
    bites: [{ x: 9.6, y: 13.8, z: 1, r: 6.2 }, { x: -5, y: 19.5, z: -4, r: 3.4 }], blasts: { front: [{ x: -7.4, y: 6.2, r: 1.2 }], left: [{ x: 1.8, y: 8.8, r: 1.1 }] },
    chimney: [-8.4, -2], sheets: [['front', 2, 2]],
  });
  // Stepped pediment. The coping stops at the jagged right edge.
  b.stamp([0,H-0.31,6.052], 0, () => {
    const outline = [[-3.917,0], [3.877,0], [3.877,1.128], [3.43,1.021], [3.31,1.466],
      [2.614,1.691], [2.528,2.117], [2.285,2.271], [2.285,4.418], [1.451,4.418],
      [1.451,5.697], [-1.451,5.697], [-1.451,4.418], [-2.285,4.418], [-2.285,2.936],
      [-3.139,2.936], [-3.139,1.444], [-3.917,1.444]];
    b.add(profile(kit, outline, 0.508), info.color, O, ONE, S.facade);
    for (const [x,y,w] of [[-3.541,1.444,0.94], [-2.717,2.936,1.018], [-1.869,4.418,1.021],
      [1.869,4.418,1.021], [0,5.697,3.126]]) {
      b.box(stone, [x,y,0], [w,0.18,0.706], S.stone);
      b.box(0x514539, [x,y+0.086,0], [w+0.039,0.079,0.753], f.satin);
      if (x<0) b.stone(stone, [x-0.198,y+0.309,0], [0.147,0.208,0.147], f.stone);
    }
    for (const x of [-1.384,0,1.384]) {
      kit.window(b, [x,1.247,0.264], [0.792,1.164], { frame: 0xc3b596, panes: [2,3], sill: true });
      b.box(stone, [x,2.053,0.321], [1.221,0.156,0.261], S.stone);
    }
    b.box(stone, [0,0.241,0.318], [7.966,0.201,0.263], S.stone);
    clock(kit, b, [0,3.621,0.322], 1.058, 1, 53);
    for (const x of [-1.334,1.334])
      b.box(0xc3b596, [x,3.383,0.301], [0.133,2.416,0.131], S.stone);
  });
  const iron = 0x343834, copper = 0x4c6a5a;
  // The balcony doubles as the ceiling of a sheltered entrance.
  b.box(stone, [0,Y-0.165,7.166], [6.932,0.329,2.387], S.stone);
  b.box(stone, [0,Y+3.45,7.1], [7,0.322,2.4], S.stone);
  for (const y of [Y+3.272,Y+3.626]) b.box(0x827960, [0,y,7.1], [7.167,0.092,2.576], f.stone);
  for (const x of [-3,-1.25,1.25,3]) {
    kit.turned(b, stone, [x,Y,7.9], [[0,0.32], [0.248,0.32], [0.258,0.283], [0.344,0.246],
      [2.795,0.207], [2.812,0.249], [2.909,0.251], [3.042,0.333], [3.267,0.333]], 'y', S.stone, 12);
    for (const y of [Y+3.157,Y+0.162]) b.box(stone, [x,y,7.9], [0.672,0.26,0.672], f.stone);
  }
  for (const x of [-2.354,0,2.354]) pendant(kit, b, [x,Y+3.289,7.229], 0.818);
  for (let i=0; i<=16; i++) {
    if (i>=10 && i<14) continue;
    const x = -3.322+i*0.414, intact = i<10, y = intact ? Y+4.153 : Y+4.015-0.087*(i-14);
    b.box(iron, [x,y,8.207], [0.056,2*(y-Y-3.642),0.065], f.satin);
    if (i<9) b.box(iron, [x+0.207,y,8.207], [0.278,0.278,0.047], f.satin, [0,0,PI/4]);
    if (i===0 || i===9 || i===14) b.stone(0xb59654, [x,2*y-Y-3.56,8.207], [0.071,0.09,0.071], f.satin);
  }
  for (const y of [Y+3.827,Y+4.664]) b.box(iron, [-1.443,y,8.207], [3.818,0.072,0.093], f.satin);
  b.box(iron, [2.825,Y+4.211,8.227], [1.296,0.069,0.073], f.satin, [0,0,-0.41]);
  for (const s of [-1,1]) {
    for (let i=0; i<5; i++) b.box(iron, [s*3.312,Y+4.124,6.316+0.386*i], [0.054,0.962,0.057], f.satin);
    b.box(iron, [s*3.312,Y+4.612,7.185], [0.078,0.074,1.991], f.satin);
  }
  for (let i=0; i<3; i++)
    b.box(stone, [0,0.38-i*0.14,8.6+i*0.4], [6.6+i*0.7,0.16,0.9], S.stone);
  kit.sign(b, 'RATHAUS', [0,Y+3.45,8.411], [2.757,0.443], { ink: '#292822', back: '#d8caa6', serif: true });
  sandbags(kit, b, [[-3.4, 9.6], [-1.6, 9.918]], 4, 2);
  sandbags(kit, b, [[1.6, 9.918], [3.6, 9.6]], 4, 6);
  // Turret on the ridge
  b.box(0x6d5a44, [-1.2, H + 6.9, 0], [1.6, 2, 1.6], f.boards);
  for (const x of [-1.75, -0.65]) for (const z of [-0.55, 0.55]) b.box(0x4a3a2b, [x, H + 8.5, z], [0.16, 1.4, 0.16], S.wood);
  b.stamp([-1.2,H+9.142,0], 0, () => {
    b.box(iron, [0,-1.19,0], [1.745,0.139,1.745], f.satin);
    b.box(iron, [0,0,0], [1.843,0.179,1.843], f.satin);
    kit.turned(b, 0x8c6941, O, [[-0.885,0.371],[-0.771,0.327],[-0.687,0.231],
      [-0.367,0.184],[-0.263,0.073],[-0.014,0.05]], 'y', f.metal, 14);
    kit.turned(b, copper, O, [[0.071,1.317],[0.144,1.328],[0.37,0.844],[0.598,0.68],
      [1.634,0.456],[1.908,0.262],[2.329,0.056]], 'y', f.satin, 8);
    b.cyl(iron, [0,2.489,0], 0.042, 0.681, 'y', f.satin, 7);
    b.stone(0xb49451, [0,2.312,0], [0.151,0.182,0.151], f.metal);
    b.move({ does: 'sway', at: [0,2.741,0], axis: 'y', angle: 0.234, seconds: 9.8 }, () => {
      b.rod(iron, [-0.549,2.721,0], [0.457,2.721,0], 0.028, f.satin, 6);
      b.add(profile(kit, [[0.38,2.554],[0.714,2.721],[0.38,2.892]], 0.062), 0xb49451, O, ONE, f.metal);
      b.box(0xb49451, [-0.501,2.721,0], [0.245,0.188,0.04], f.metal);
    });
  });
  rubble(kit, b, S, 8.2, 7.4, 2.6, 2, 1.6, 4, 0, 80);
}
