import { PI, O } from '../shared/shapes.js';
import { house, skins, rubble, flames } from '../shared/ruin.js';
export const info = {
  kind: 'building', footprint: [34.56, 19.123], type: 'work', name: 'Bombed machine works', about: 'Brick halls beside the freight siding, with a broken chimney', color: 0x7d4a37,
  paints: [{ name: 'Roof', color: 0x4a4744 }],
};
export default function (kit) {
  const b = kit.batch('Factory'), f = kit.finish, r = kit.random(12);
  const S = skins(kit, { soot: 0.75, seed: 6 });
  S.facade = S.brick;
  const look = { S, color: 0x7d4a37, roof: 0x4a4744, shutters: null, trim: 0x8f8574, chimney: null };
  b.stamp([-7, 0, 0], 0, () => house(kit, b, { ...look, w: 20, d: 12, threshold: 1.126, floors: 2, fh: 4, rise: 4, seed: 31, glass: 0.25, bites: [{ x: 6.5, y: 12, z: -2, r: 6.4 }, { x: -6, y: 13.6, z: 4, r: 3 }], blasts: { front: [{ x: -4.9, y: 2.8, r: 1.3 }] }, lost: 0.04 }));
  b.stamp([9.6, 0, 0], 0, () => house(kit, b, { ...look, w: 13, d: 10.5, floors: 1, fh: 5, rise: 3.4, seed: 33, glass: 0, gut: 0.5, heaps: [[2, 5.6, 3, 1.6, 1.1]] }));
  // A cast-iron collar follows the taper at each level, with a seam
  // and a row of bolts. The shattered top is open to the dark flue.
  const iron = 0x393834, rust = 0x6d442e, buff = 0xa68254;
  b.stamp([4.2,0,-7.4], 0, () => {
    const radius = (y) => 1.361-0.02667*y;
    kit.turned(b, info.color, O, [[0,1.601], [1.035,1.601], [1.293,1.331],
      [16.504,radius(16.504)], [16.506,0.613], [13.837,0.609], [13.828,0]], 'y', S.brick, 26);
    b.cyl(0x171616, [0,14.31,0], 0.622, 0.027, 'y', f.matte, 20);
    for (let i=0; i<10; i++) {
      const a = i*PI/5+1;
      for (let j=0; j<4-i*0.461; j++) {
        const y = 16.836+j*0.698, R = radius(y)-0.115;
        b.box(info.color, [R*Math.cos(a),y,R*Math.sin(a)], [0.317,0.711,0.507], S.brick, [0,-a,0]);
      }
    }
    for (const y of [1.027,2.573,5.193,8.603,11.948,15.423]) {
      const R = y < 1.1 ? 1.616 : radius(y)+0.024;
      b.cyl(iron, [0,y,0], R, 0.151, 'y', f.blackIron, 26);
      b.box(rust, [0,y,R], [0.178,0.167,0.066], f.satin);
      b.cyl(buff, [0,y,R+0.039], 0.041, 0.051, 'z', f.satin, 6);
    }
    for (const x of [-0.237,0.237]) b.rod(iron, [x,1.248,1.531], [x,15.718,1.146], 0.028, f.blackIron, 6);
    for (let j=0; j<39; j++) {
      const y = 1.436+j*0.372;
      b.cyl(iron, [0,y,radius(y)+0.199], 0.024, 0.516, 'x', f.blackIron, 6);
      if (j%6===1) for (const x of [-0.237,0.237])
        b.cyl(rust, [x,y,radius(y)+0.05], 0.036, 0.298, 'z', f.satin, 6);
    }
  });

  // Long ridge ventilator and rusted tie bars under the eaves.
  b.box(iron, [-11.291,12.773,0], [8.14,1.244,1.379], f.blackIron);
  for (const s of [-1,1]) {
    b.box(0x534c40, [-11.291,13.451,0.571*s], [8.476,0.139,1.189], f.satin, [0.29*s,0,0]);
    for (let j=0; j<5; j++) b.box(0x827361, [-11.291,12.559+j*0.154,0.755*s], [8.093,0.042,0.159], f.satin, [0.432*s,0,0]);
    for (let i=0; i<8; i++) b.box(iron, [-15.274+1.132*i,12.789,s*0.797], [0.091,0.932,0.119], f.blackIron);
    for (let i=0; i<8; i++) {
      const x = -15.756+i*2.5;
      if (i===6 || (i===4 && s>0)) continue;
      b.box(iron, [x,7.292,s*6.124], [1.431,0.163,0.211], f.blackIron);
      for (let j=0; j<4; j++) b.box(iron, [x,5.814+0.353*j,s*6.112], [1.031,0.037,0.042], f.blackIron);
    }
  }
  kit.sign(b, 'MASCHINENFABRIK', [-7,4.412,6.136], [7.627,0.724], { ink: '#e1d3ac', back: '#34433f', serif: true });
  for (const x of [-10.982,-3.018]) b.box(rust, [x,4.419,6.131], [0.195,0.972,0.193], f.satin);

  // The door opens onto a loading dock. Equipment on the dock casts
  // small contact shadows through the gaps between planks and drums.
  b.box(0x8b8376, [-7,0.536,7.3], [19,1.072,2.6], S.stone);
  b.box(0x68675e, [-7,1.083,7.3], [19.117,0.085,2.682], f.stone);
  for (let i=0; i<6; i++)
    b.box(0x8b8376, [-16.05-0.167*i,0.963-0.174*i,7.241], [0.301,0.228,1.759], S.stone);
  for (let i=0; i<9; i++) b.stamp([-14.446+(i%5)*1.21,1.13+(i>4 ? 0.647 : 0),7.183+(i%2)*0.129], r()*0.182, () => {
    const color = [0x735534,0x645337,0x78643e][i%3];
    b.box(color, [0,0.309,0], [0.987,0.594,0.776], f.boards);
    for (const s of [-1,1]) {
      b.box(0x99764d, [s*0.387,0.314,0], [0.101,0.644,0.843], f.boards);
      b.box(0x956f4e, [0,0.319,s*0.394], [0.927,0.089,0.056], f.boards, [0,0,0.58*s]);
    }
    b.box(0x403629, [0,0.605,0], [1.026,0.043,0.794], f.satin);
  });
  const drum = (at, turn, color) => b.stamp(at, turn, () => {
    kit.turned(b, color, O, [[-0.451,0],[-0.451,0.301],[-0.404,0.287],
      [0.407,0.287],[0.451,0.301],[0.451,0]], 'y', f.satin, 16);
    for (const y of [-0.435,-0.162,0.162,0.435]) b.cyl(iron, [0,y,0], 0.307, 0.026, 'y', f.blackIron, 16);
    b.cyl(rust, [0,0.463,0.185], 0.047, 0.03, 'y', f.satin, 9);
  });
  for (let i=0; i<6; i++) drum([-4.436+(i%3)*0.713,1.576,6.9+Math.floor(i/3)*0.714], 0, i%2 ? 0x5c4a35 : 0x454e45);
  drum([-1.984,1.426,7.47], [0,0.213,PI/2], 0x4b4f45);

  // A fallen lattice jib against the loading ramp, complete with sheave
  // and a loose wire draped across the end.
  const strut = (t,s) => [2.739-3.722*t+s*(0.446-0.211*t),0.061+5.676*t,8.784-3.289*t];
  for (const s of [-1,1]) b.rod(rust, strut(0,s), strut(1,s), 0.097, f.blackIron, 6);
  for (let j=0; j<8; j++) {
    const s = j%2 ? 1 : -1;
    b.rod(iron, strut(j/8,s), strut((j+1)/8,-s), 0.054, f.blackIron, 6);
  }
  b.cyl(iron, [-0.982,5.737,5.495], 0.313, 0.489, 'x', f.satin, 14);
  b.pipe(0x393029, [[-0.982,5.737,5.495],[-1.147,3.737,6.127],[-1.277,1.366,6.705],[-1.364,1.171,7.419]], 0.031, f.blackIron);
  rubble(kit, b, S, 1.4, -5.6, 4.6, 3, 1.8, 5, 0, 110);
  rubble(kit, b, S, 9, 0, 4.8, 3.6, 1.6, 6, 0.3, 90);
  flames(kit, b, [10.6, 1.7, 0.6], 1.8, 2);
  kit.sparks([10.6, 3, 0.6], { height: 10, amount: 26 });
  kit.smoke([10.4, 5, 0], { size: 3, height: 36, drift: 16, seconds: 14, puffs: 50, color: 0x1c1a19 });
}
