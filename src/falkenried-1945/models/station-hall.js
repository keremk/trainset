import { house, rubble } from '../shared/ruin.js';
import { sandbags, PI, O } from '../shared/shapes.js';
import { clock, pendant } from '../shared/ornament.js';

export const info = {
  kind: 'building', footprint: [33.342, 19.005], type: 'station', name: 'Falkenried station', about: 'Bombed station building with a broken platform roof', color: 0xb8a37c,
  paints: [{ name: 'Roof', color: 0x5d4037 }],
};
const iron = 0x283532, brass = 0xb69460, wood = 0x67452d, cream = 0xd7cbac;

function nameboard(kit, b, at, width, height, reverse) {
  const { satin, boards } = kit.finish;
  const edge = reverse ? 0x544e3f : 0x192a34;
  const text = kit.lettering('FALKENRIED', reverse ? '#332b24' : '#f5efde');
  b.stamp(at, 0, () => {
    b.box(edge, O, [width+0.189, height+0.156, 0.152], boards);
    b.box(reverse ? cream : edge, [0,0,0.08], [width+0.043, height+0.035, 0.034], satin);
    for (const s of [-1,1]) {
      b.box(reverse ? edge : cream, [0,(height/2-0.032)*s,0.102], [width-0.061, 0.031, 0.013], satin);
      b.box(reverse ? edge : cream, [(width/2-0.036)*s,0,0.102], [0.031, height-0.057, 0.013], satin);
      for (const q of [-1,1])
        b.cyl(brass, [(width/2-0.111)*s,(height/2-0.106)*q,0.105], 0.026, 0.022, 'z', satin, 7);
    }
    b.plane(0xffffff, [0,0,0.11], width-0.373, height-0.078, text);
    if (!reverse) b.plane(0xffffff, [0,0,-0.079], width-0.28, height-0.084, text, [0,PI,0]);
  });
}

function canopy(kit, b, S) {
  const { satin, stone } = kit.finish;
  const r = kit.random(6);
  for (let i = 0; i < 8; i++) {
    const x = -14 + i*4, bent = i === 6;
    b.stamp([x,0,7.608], [0,0,bent ? 0.35 : 0], () => {
      b.box(0x877967, [0,0.154,0], [0.427,0.309,0.427], stone);
      b.box(iron, [0,1.882,0], [0.192,3.376,0.192], satin);
      for (const y of [0.32,0.628,2.683,3.421])
        b.box(iron, [0,y,0], [0.267,0.111,0.267], satin);
      for (const s of [-1,1]) if ((s < 0 && i) || (s > 0 && i < 7)) {
        b.box(iron, [s*0.497,3.134,0], [0.11,1.213,0.098], satin, [0,0,-s*0.924]);
        b.rod(iron, [s*0.276,2.964,0], [s*0.276,3.528,0], 0.031, satin, 6);
        b.rod(iron, [s*0.553,3.187,0], [s*0.553,3.528,0], 0.031, satin, 6);
      }
      b.rod(iron, [0,2.703,0], [0,3.602,-1.416], 0.062, satin, 6);
      for (const y of [0.341,2.701,3.437]) b.cyl(brass, [0,y,0.137], 0.039, 0.041, 'z', satin, 7);
    });
    if (bent) continue;
    b.box(wood, [x,3.713,6.196], [0.166,0.226,4.089], S.wood, [0.08,0,0]);
    b.box(iron, [x,3.571,6.196], [0.109,0.104,4.094], satin, [0.08,0,0]);
    if (i%2 === 0) pendant(kit, b, [x,3.596,5.771], 0.791);
  }
  b.box(iron, [-4.02,3.553,7.607], [20.308,0.206,0.211], satin);
  b.box(iron, [10.251,2.529,7.707], [7.529,0.186,0.212], satin, [0.034,0,-0.288]);
  b.box(wood, [-2.428,3.819,4.513], [24.662,0.196,0.183], S.wood);
  for (let i = 0; i < 46; i++) {
    const x = -14.6+i*0.63;
    if (x > 7 || (r() < 0.15 && x>1)) continue;
    const broken = x>3 && r() < 0.53, d = broken ? 1.482+1.285*r() : 4.2;
    const z = 4.134+d/2, y = 3.838+(6.2-z)*0.08;
    b.box(0x55504a, [x,y,z], [0.625,0.068,d], S.tiles, [0.08,broken ? 0.071*r() : 0,0]);
    b.box(iron, [x-0.289,y+0.051,z], [0.033,0.079,d], satin, [0.08,0,0]);
  }
  b.box(iron, [-6.479,3.602,8.231], [16.829,0.207,0.136], satin);
  b.box(cream, [-6.479,3.588,8.307], [16.831,0.051,0.026], satin);
  for (let i = 0; i < 52; i++) {
    const x = -14.654+i*0.32;
    b.box(iron, [x,3.504,8.231], [0.194,0.152,0.103], satin, [0,0,PI/4]);
  }
  for (const x of [-4.928,-1.114]) b.box(iron, [x,3.391,7.885], [0.061,0.414,0.064], satin);
  nameboard(kit, b, [-3,2.849,7.912], 4.872, 0.741, false);
  // Raised on an iron cradle above the eaves, instead of a floating transfer.
  for (const x of [-1.89,1.89]) {
    b.box(iron, [x,7.222,4.716], [0.064,0.768,0.077], satin);
    b.rod(iron, [x,7.722,4.711], [x,7.811,3.875], 0.037, satin, 6);
  }
  nameboard(kit, b, [0,7.676,4.756], 4.635, 0.747, true);
  b.box(iron, [3.375,3.475,7.609], [0.163,0.286,0.174], satin);
  clock(kit, b, [3.375,2.946,7.688], 0.522, 3, 0, true);
}


function bench(kit, b, x, z) {
  const { boards, satin } = kit.finish;
  b.stamp([x,0,z], 0, () => {
    for (let i=0; i<4; i++) {
      b.box(wood, [0,0.492,-0.23+i*0.153], [2.478,0.063,0.137], boards);
      if (i<3) b.box(wood, [0,0.692+i*0.158,-0.284-i*0.029], [2.478,0.136,0.059], boards, [-0.183,0,0]);
    }
    for (const x of [-0.96,0.96]) {
      b.box(iron, [x,0.442,0], [0.087,0.073,0.645], satin);
      for (const s of [-1,1]) {
        b.box(iron, [x,0.23,0.194*s], [0.079,0.439,0.07], satin, [-s*0.301,0,0]);
        b.box(iron, [x,0.035,0.257*s], [0.12,0.063,0.147], satin);
      }
      b.rod(iron, [x,0.421,-0.287], [x,1.061,-0.405], 0.036, satin, 6);
      b.rod(iron, [x,0.509,0.195], [x,0.71,0.212], 0.026, satin, 6);
      b.box(iron, [x,0.713,-0.029], [0.067,0.074,0.551], satin);
      for (const y of [0.692,1.016]) b.cyl(brass, [x,y,-0.245-(y-0.692)*0.18], 0.018, 0.028, 'z', satin, 6);
    }
  });
}

function cart(kit, b) {
  const { satin, boards, matte } = kit.finish;
  b.stamp([-1.61,0,8.514], 0.261, () => {
    for (const x of [-0.719,0.719]) {
      b.box(iron, [x,0.412,0], [0.196,0.247,0.612], satin);
      b.cyl(iron, [x,0.269,0], 0.067, 1.073, 'z', satin, 8);
      for (const s of [-1,1]) {
        b.ring(iron, [x,0.269,s*0.459], 0.238, 0.033, 'z', satin, 14);
        b.cyl(brass, [x,0.269,s*0.481], 0.073, 0.134, 'z', satin, 9);
        for (let i = 0; i < 5; i++)
          b.box(wood, [x,0.269,s*0.459], [0.477,0.032,0.042], boards, [0,0,i*PI/5]);
      }
    }
    for (let i=0; i<5; i++) b.box(0x805a37, [0,0.561,i*0.193-0.386], [2.158,0.081,0.183], boards);
    for (const s of [-1,1]) {
      b.box(iron, [0,0.554,s*0.483], [2.219,0.118,0.057], satin);
      b.rod(iron, [-1.052,0.564,s*0.41], [-1.279,1.284,s*0.41], 0.034, satin, 7);
    }
    b.box(wood, [-1.104,0.823,0], [0.07,0.167,0.92], boards, [0,0,0.304]);
    b.cyl(wood, [-1.279,1.284,0], 0.045, 1.03, 'z', boards, 8);
    const suitcase = (x, y, z, turn, color) => b.stamp([x,y,z], turn, () => {
      b.round(color, [0,0.187,0], [0.807,0.367,0.532], 0.042, matte);
      for (const s of [-1,1]) {
        b.box(0x422f23, [s*0.247,0.19,0], [0.048,0.381,0.544], matte);
        b.box(brass, [s*0.247,0.217,0.275], [0.077,0.067,0.018], satin);
        b.box(brass, [s*0.103,0.205,0.284], [0.035,0.044,0.058], satin);
      }
      b.box(0x403122, [0,0.208,0.317], [0.224,0.037,0.039], matte);
      b.box(cream, [0.103,0.151,0.279], [0.121,0.068,0.011], matte, [0,0,0.29]);
    });
    suitcase(-0.506,0.604,0.06,0.084,0x71442b);
    suitcase(0.387,0.604,-0.058,-0.143,0x485749);
    suitcase(-0.024,0.986,0.083,0.131,0x875a36);
  });
}

function timetable(kit, b, at) {
  const map = kit.texture(176, 224, (c) => {
    c.fillStyle = '#d7c6a2'; c.fillRect(0,0,176,224);
    c.fillStyle = '#362a21'; c.textAlign = 'center'; c.font = 'bold 19px Georgia, serif';
    c.fillText('Fahrplan', 88, 23);
    for (let i = 0; i < 10; i++) {
      const y = 33+i*18;
      c.fillRect(6,y,164,1);
      c.font = 'bold 10px sans-serif'; c.fillText((5+i)+'.'+(i%2?'20':'45'), 25, y+12);
      for (let x=53; x<168; x+=26) {
        c.fillRect(x,y+5,18,2); c.fillRect(x,y+10,12,2);
      }
    }
  });
  b.stamp(at, 0, () => {
    b.box(wood, O, [1.124,1.469,0.146], kit.finish.boards);
    b.plane(0xffffff, [0,0,0.081], 0.968, 1.307, kit.material({ map }));
    b.box(iron, [0,0.732,0.072], [1.248,0.069,0.216], kit.finish.satin);
  });
}

export default function (kit) {
  const b = kit.batch('Station');
  const look = { color: 0xb8a37c, roof: 0x5d4037, shutters: 0x47543f, soot: 0.45, bare: -0.02 };
  const main = house(kit, b, { ...look, w: 13, d: 9, floors: 2, fh: 3.4, rise: 4.6, seed: 21, glass: 0.5, bites: [{ x: 3.4, y: 13.6, z: 1.6, r: 4.4 }], blasts: { back: [{ x: -3.2, y: 5.6, r: 1.1 }] }, chimney: [-3.6, -1] });
  const S = main.S;
  b.stamp([-11, 0, 0], 0, () => house(kit, b, { ...look, S, w: 8.6, d: 7.6, floors: 1, fh: 3.6, rise: 3, seed: 23, glass: 0.6, chimney: null, lost: 0.05 }));
  b.stamp([11, 0, 0], 0, () => house(kit, b, { ...look, S, w: 8.6, d: 7.6, floors: 1, fh: 3.6, rise: 3, seed: 25, glass: 0.2, chimney: null, bites: [{ x: 2.6, y: 5.6, z: 1.6, r: 4.8 }] }));
  canopy(kit, b, S);
  bench(kit, b, -11.26, 4.516);
  bench(kit, b, -6.752, 5.217);
  timetable(kit, b, [1.305,1.864,4.631]);
  cart(kit, b);
  sandbags(kit, b, [[4.4, 8.4], [7, 8.6], [8.2, 7.6]], 4, 4);
  rubble(kit, b, S, 12.4, 4.6, 3.6, 2.6, 1.5, 7, 0, 90);
  rubble(kit, b, S, 2.6, -5.6, 2.4, 1.2, 0.8, 9, 0, 40);
}
