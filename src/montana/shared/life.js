// Who is out today: the people, horses and wagons of Copper Bluff, drawn into one batch.
import { cowboy, lady, child } from './people.js';
import { horse, steer, dog } from './animals.js';
import { buckboard, covered, stagecoach, baggageCart } from './wagons.js';
import { thing } from './western.js';
import * as prop from './props.js';

const PI = Math.PI;

export function streetLife(kit, b, put) {
  const cow = (x, z, turn, o = {}, y) => put(x, z, turn, () => cowboy(kit, b, o), y);
  const dame = (x, z, turn, o = {}, y) => put(x, z, turn, () => lady(kit, b, o), y);
  const kid = (x, z, turn, o = {}, y) => put(x, z, turn, () => child(kit, b, o), y);
  const gent = (x, z, turn, o = {}, y) => cow(x, z, turn, { hat: 0, bowler: 0x2b2825, coat: 0x3f4048, vest: 0x5b4a3a, trousers: 0x3a3a40, bandana: 0, shirt: 0xeee7d8, gun: false, ...o }, y);
  const mount = (x, z, turn, h = {}, r = {}, y) => put(x, z, turn, () => { horse(kit, b, { step: 1, ...h }); b.stamp([0, 1.5, -0.06], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'ride', left: 'hold', right: 'rest', ...r })); }, y);

  // Traffic on Main Street
  put(41, 29.6, -PI / 2, () => stagecoach(kit, b));
  put(14.2, 28.2, PI / 2, () => buckboard(kit, b, { cargo: 'sacks', step: 0, driver: { shirt: 0x7d7048, hat: 0xb59a6c, beard: 0x8a8178, hair: 0x8a8178 } }));
  put(-21, 34.2, -PI / 2, () => buckboard(kit, b, { cargo: 'hay', color: 0x6d4a30, single: false, driver: { shirt: 0x9a4a38, vest: 0, hat: 0xc2a468 } }));
  put(66, 33.8, -PI / 2, () => buckboard(kit, b, { color: 0x1f2a26, wheels: 0x8f2b1f, coats: [0x2b211c], driver: { hat: 0, bowler: 0x2b2825, coat: 0x3a3a40, shirt: 0xeee7d8, bandana: 0 }, woman: { dress: 0x7f8fa8, trim: 0xf3ecdb, hat: 0xe3cf9a, left: 'clasp', right: 'clasp' } }));
  put(-69, 31, PI / 2, () => covered(kit, b, {}), 7.42);
  put(25.6, 46.5, PI, () => buckboard(kit, b, { cargo: 'barrels', color: 0x5a3b28, single: false, coats: [0x9a8f82, 0x8f6a45] }));
  mount(-5, 32.4, PI / 2, { coat: 0x8f6a45, mane: 0xe0d3b8 }, { shirt: 0x7c3f38, hat: 0x3d3027, chaps: 0x6b4529 });
  mount(-3.4, 34.3, PI / 2 + 0.1, { coat: 0x2f2420, blaze: 0xeee6d6, socks: 0xd8cfbd }, { shirt: 0x4f6a86, hat: 0xc2a468, moustache: 0x3a281b });
  mount(56, 30.4, -PI / 2, { coat: 0x9a8f82, mane: 0x4a4440 }, { shirt: 0x55624a, vest: 0x2f2822, hat: 0x5a4a38, beard: 0x9c9384, hair: 0x9c9384 });

  // Horses at the hitching rails
  const rail = (x, z, long, coats) => {
    put(x, z, 0, () => thing.hitch(b, kit, 0, 0, long));
    coats.forEach((coat, i) => put(x + (i - (coats.length - 1) / 2) * 1.25, z + 1.65, PI + 0.12 * Math.sin(i * 5 + x), () => horse(kit, b, { coat, mane: i % 2 ? 0xd9c9a6 : 0x20160f, blaze: i % 3 ? 0 : 0xeee6d6, socks: i % 2 ? 0xd8cfbd : 0, blanket: [0x9c2f26, 0x35506b, 0x8a7a45][i % 3] })));
  };
  rail(-1.2, 25.85, 4.4, [0x6b3f22, 0x8f6a45, 0x2f2420]);
  rail(8.2, 25.85, 4.4, [0x9a8f82, 0x7a4a26, 0x54331f]);
  rail(-13.8, 25.85, 2.8, [0x3a2a22, 0x8f6a45]);
  rail(31.2, 25.85, 2.8, [0x7a4a26]);
  rail(48.6, 25.85, 2.6, [0x54331f]);
  put(24.2, 26.1, 0, () => thing.trough(b, kit, 0, 0, 2.6));
  put(-25.8, 26.2, 0, () => thing.trough(b, kit, 0, 0, 2.6));

  // On foot in the street
  dame(9.2, 31.6, 0.5, { dress: 0x8c2f39, trim: 0xefe4cc, hat: 0xd9c08a, parasol: 0xf1e6cf, left: 'parasol', right: 'down' });
  gent(10.1, 31.2, 0.45, { moustache: 0x3a281b, left: 'belt', right: 'stand' });
  dame(26.4, 33.2, -1.2, { dress: 0x3f5f78, trim: 0xe9dfc8, hat: 0x5c4a38, left: 'basket', right: 'down' });
  dame(27.1, 34.0, -1.1, { dress: 0x6d7a4a, trim: 0xefe4cc, bonnet: 0xf0e8d2, left: 'clasp', right: 'clasp', hair: 0x8a5a34 });
  cow(-8.8, 28.4, 0.3, { star: true, vest: 0x2b2825, shirt: 0xe6dcc4, hat: 0xd9cba8, moustache: 0x8a8178, hair: 0x8a8178, left: 'belt', right: 'belt' });
  cow(-28.3, 30.2, 1.2, { shirt: 0x9a7a4a, left: 'hip', right: 'point', hat: 0x6f5a40 });
  cow(-27.1, 30.5, -1.4, { shirt: 0x5d6f86, vest: 0, left: 'belt', right: 'hip', hat: 0x3d3027, chaps: 0x7a5230 });
  cow(-27.6, 29.3, 0.1, { shirt: 0x6b3a34, left: 'stand', right: 'drink', beard: 0x4a3322 });
  kid(-15.2, 30.4, 1.3, { color: 0x6b7f96 });
  kid(-13.9, 30.9, 1.5, { girl: true, color: 0xb5785c });
  put(-12.7, 30.7, 1.4, () => dog(kit, b));
  put(-13.2, 31.2, 1.5, () => b.ring(0x9a7c54, [0, 0.36, 0], 0.35, 0.02, 'x', kit.finish.matte));
  gent(45.6, 27.4, -0.9, { coat: 0x5a4a38, bowler: 0x5a4a38, left: 'hold', right: 'point' });
  dame(37.4, 26.7, 0.4, { dress: 0x5b3f63, trim: 0xe9dfc8, hat: 0x3f2f3a, left: 'wave', right: 'clasp' });
  dame(70.2, 28.2, 0.8, { dress: 0xb0693f, trim: 0xf3ecdb, hat: 0xe3cf9a, parasol: 0xe9c9b0, left: 'parasol', right: 'down', hair: 0x2e1f18 });
  kid(71, 28.6, 0.7, { girl: true, color: 0xe6dcc4 });
  cow(58.5, 36, 2.6, { shirt: 0x55624a, vest: 0, left: 'stand', right: 'up', hat: 0xb59a6c });

  // The medicine show on the open ground across from the saloon
  put(3.5, 45, PI / 2, () => covered(kit, b, { horses: false, color: 0x3f6b62, canvas: 0xe9dcb4 }));
  put(3.4, 46.35, 0, () => {
    b.box(0x8a2f26, [0, 1.95, 0], [3.7, 1.05, 0.05], kit.finish.satin);
    b.box(0xd9b45a, [0, 1.95, 0.02], [3.55, 0.9, 0.03], kit.finish.satin);
    kit.sign(b, 'DR. BELL’S', [0, 2.17, 0.045], [2.1, 0.36], { ink: '#5a1d16', back: 'none' });
    kit.sign(b, 'WONDER ELIXIR', [0, 1.77, 0.045], [2.9, 0.36], { ink: '#1f3f3a', back: 'none' });
    b.box(0x8a7760, [0.2, 0.6, 1.1], [3.2, 0.1, 1.7], kit.finish.boards);
    for (const x of [-1.2, 0.2, 1.6]) thing.barrel(b, kit, x, 0, 1.1, 0.62);
    b.box(0x5b3b28, [1.2, 0.95, 1.1], [0.8, 0.6, 0.5], kit.finish.boards);
    for (let i = 0; i < 12; i++) b.cyl([0x2f5a48, 0x7a3a22, 0x35506b][i % 3], [0.88 + (i % 6) * 0.13, 1.36, 1 + Math.floor(i / 6) * 0.18], 0.035, 0.2, 'y', kit.finish.enamel, 8, 0.02);
  });
  gent(3.5, 47.5, 0.1, { coat: 0x6b2f3a, bowler: 0x1f1c1a, left: 'up', right: 'hold', moustache: 0x1f1714 }, 8.06);
  [[1.2, 50.2, 0.6], [2.2, 50.8, 0.2], [3.1, 50.1, 0], [4.2, 50.6, -0.2], [5.3, 50.0, -0.5], [6.1, 50.9, -0.6], [2.9, 51.9, 0.1], [4.8, 52.0, -0.25]].forEach(([x, z, t], i) => {
    if (i % 3 === 0) dame(x, z, PI + t, { dress: [0x7d5a72, 0x4a6b5a, 0x9a5a3c][i / 3], trim: 0xefe4cc, bonnet: i ? 0 : 0xf0e8d2, hat: i ? 0x6b4a34 : 0, left: 'clasp', right: i === 6 ? 'fan' : 'clasp' });
    else if (i % 3 === 1) cow(x, z, PI + t, { shirt: [0x8c5b3c, 0x4f6a86, 0x7d7048][(i / 3) | 0], hat: [0x8a6a45, 0x3d3027, 0xc2a468][(i / 3) | 0], left: 'belt', right: 'hip', vest: i > 4 ? 0 : 0x4a3524 });
    else gent(x, z, PI + t, { left: 'belt', right: 'stand', coat: i > 4 ? 0x5a4a38 : 0x3a3f4a });
  });
  kid(3.6, 49.2, PI, { color: 0x8a4a34 });

  // Around the well
  put(-10, 45, 0.3, () => prop.well(kit, b));
  dame(-8.4, 45.7, -1.9, { dress: 0x7a6a55, trim: 0xe6dcc4, apron: 0xefe8d8, bonnet: 0xe9dfc8, left: 'clasp', right: 'down' });
  dame(-11.4, 46.4, 2.4, { dress: 0x55687c, trim: 0xe6dcc4, apron: 0xe9dfc8, left: 'basket', right: 'hip', hair: 0xa06a3a });

  // The horse corral
  mount(-34, 53, 0.9, { coat: 0x9c6b3a, mane: 0xeadfc6, step: 1.6 }, { left: 'hold', right: 'up', shirt: 0x3f5f78, chaps: 0x8a6a42, hat: 0x3d3027 });
  [[-39.5, 49, 0.6, 0x54331f, 1], [-28.5, 48.5, -1.1, 0x9a8f82, 0], [-41, 57.5, 2.2, 0x2f2420, 0], [-27.6, 57.8, -2.3, 0x8f6a45, 1], [-30.4, 58.6, 1.8, 0x6b3f22, 0], [-38.4, 50.8, 1.2, 0xb59a78, 0]].forEach(([x, z, t, coat, g]) => put(x, z, t, () => horse(kit, b, { coat, graze: !!g, saddle: false, blaze: g ? 0xeee6d6 : 0 })));
  cow(-24.2, 52.6, -PI / 2, { left: 'rest', right: 'rest', shirt: 0x7c3f38, hat: 0xb59a6c });
  cow(-24.2, 54.1, -PI / 2, { left: 'rest', right: 'hip', shirt: 0x8d8468, vest: 0, hat: 0x5a4a38, moustache: 0x8a8178 });

  // Behind the shops
  for (const [x, z, t] of [[-21, 3, 0.2], [2, 2.2, 0], [31, 1.8, 0.1], [51, 2.6, -0.1], [75, 1.5, 0.15]]) put(x, z, t, () => prop.outhouse(kit, b));
  put(9.5, 2.6, 0.05, () => prop.laundry(kit, b, 6.4, 3));
  put(38, 2.2, -0.04, () => prop.laundry(kit, b, 7.4, 8));
  put(88.4, 6.6, 0.1, () => prop.laundry(kit, b, 5, 12));
  dame(11.4, 3.9, PI, { dress: 0x8a6f52, apron: 0xf0e9da, bonnet: 0xe9dfc8, left: 'hip', right: 'down' });
  dame(35.6, 3.6, 2.6, { dress: 0x6b5a6e, apron: 0xf0e9da, left: 'basket', right: 'wave', hair: 0x3a2418 });
  put(-9.5, 7.2, 0.1, () => prop.woodpile(kit, b, 3.6, 5));
  put(18, 5.2, 0, () => prop.woodpile(kit, b, 4.4, 5));
  put(62, 6.8, 0.1, () => prop.woodpile(kit, b, 3, 4));
  put(24.5, 5.8, 0.8, () => { for (const [x, z, y] of [[0, 0, 0], [0.75, 0.1, 0], [0.35, 0.05, 0.92], [1.5, 0.3, 0]]) thing.barrel(b, kit, x, y, z); });
  put(-3.4, 5.6, 0, () => { for (const [x, z, y] of [[0, 0, 0], [0.7, 0, 0], [0.3, 0.7, 0], [0.4, 0.2, 0.9]]) thing.barrel(b, kit, x, y, z, 1.05); });
  put(-39, 5.8, 1.57, () => buckboard(kit, b, { driver: null, single: true, step: 0, color: 0x6d4a30 }));

  // Church and home
  dame(93.4, 24.4, 0.6, { dress: 0x4a5f78, trim: 0xf3ecdb, hat: 0xd9c08a, left: 'clasp', right: 'clasp' });
  gent(92.4, 24.1, 0.9, { left: 'belt', right: 'stand', beard: 0x6b5a4a });
  kid(94.4, 24.8, 0.3, { girl: true, color: 0xf0e8d2 });
  dame(90.2, 60.2, 2.6, { dress: 0x6d7a4a, apron: 0xf0e9da, bonnet: 0xf0e8d2, left: 'basket', right: 'down' });
}

export function depotLife(kit, b, put, y) {
  const PIh = PI / 2;
  const cow = (x, z, turn, o) => put(x, z, turn, () => cowboy(kit, b, o), y);
  const dame = (x, z, turn, o) => put(x, z, turn, () => lady(kit, b, o), y);
  dame(37.2, 65.6, 0.2, { dress: 0x8a3c44, trim: 0xefe4cc, hat: 0x4a3530, parasol: 0xf1e6cf, left: 'parasol', right: 'clasp' });
  dame(38.2, 65.2, -0.4, { dress: 0x5f7a70, trim: 0xf3ecdb, hat: 0xd9c08a, left: 'clasp', right: 'fan', hair: 0x8a5a34 });
  put(39, 65.7, 0.1, () => child(kit, b, { girl: true, color: 0xefe4cc }), y);
  cow(43.4, 65.3, 0.3, { hat: 0, bowler: 0x2b2825, coat: 0x3f4048, vest: 0x6b5a45, shirt: 0xeee7d8, bandana: 0, gun: false, left: 'hold', right: 'stand', moustache: 0x3a281b });
  cow(48.8, 65.9, -0.2, { hat: 0, cap: 0x23262e, coat: 0x2b3140, vest: 0x2b3140, trousers: 0x2b3140, shirt: 0xeee7d8, bandana: 0, gun: false, left: 'hold', right: 'up', beard: 0xb8b0a2, hair: 0xb8b0a2 });
  cow(54.4, 64.6, 0.8, { shirt: 0x9a7a4a, hat: 0xb59a6c, left: 'belt', right: 'hip', chaps: 0x6b4529 });
  cow(55.4, 65.1, -0.9, { shirt: 0x4f6a86, hat: 0x3d3027, left: 'hip', right: 'drink' });
  dame(29.4, 65.3, 0.3, { dress: 0x4a5f78, trim: 0xe9dfc8, hat: 0x6b3f3a, shawl: 0x9a7a5c, left: 'clasp', right: 'clasp', hair: 0x9c9384 });
  dame(57.4, 66.2, -0.3, { dress: 0xb08a4a, trim: 0xf3ecdb, hat: 0x5a3a2a, left: 'wave', right: 'down' });
  put(33.6, 63.9, PIh + 0.1, () => baggageCart(kit, b), y);
  put(59.4, 63.8, PIh - 0.15, () => baggageCart(kit, b), y);
  cow(31.6, 63.9, PIh, { hat: 0, cap: 0x5a2a22, shirt: 0xe6dcc4, vest: 0x5a2a22, trousers: 0x3a3a40, bandana: 0, gun: false, left: 'hold', right: 'hold' });
  put(41.2, 65.0, 0.2, () => {
    for (const [x, z, w, h, d, c] of [[0, 0, 0.9, 0.5, 0.5, 0x5a3b24], [0.1, 0, 0.6, 0.3, 0.4, 0x8a6a42], [0.85, 0.2, 0.5, 0.36, 0.3, 0x46513f]]) {
      const up = c === 0x8a6a42 ? 0.5 : 0;
      b.round(c, [x, up + h / 2, z], [w, h, d], 0.03, kit.finish.satin);
      for (const s of [-0.3, 0.3]) b.box(0xb98f4a, [x + s * w, up + h / 2, z], [0.04, h + 0.012, d + 0.012], kit.finish.satin);
    }
  }, y);
  for (const x of [30.5, 61.5]) put(x, 59.5, 0, () => thing.bench(b, kit, 0, 0, 0, 2), y);
}

export function rangeLife(kit, b, put) {
  const mount = (x, z, turn, h = {}, r = {}) => put(x, z, turn, () => { horse(kit, b, { step: 1, ...h }); b.stamp([0, 1.5, -0.06], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'ride', left: 'hold', right: 'rest', ...r })); });
  const cow = (x, z, turn, o) => put(x, z, turn, () => cowboy(kit, b, o));

  // The camp west of the canyon
  put(-101, 44.5, 0.5, () => covered(kit, b, { chuck: true, horses: false, color: 0x5a5f4a }));
  put(-97.5, 51.5, 0.2, () => prop.campfire(kit, b));
  put(-103.4, 53.4, 1.2, () => prop.bedroll(kit, b));
  put(-101.6, 56, 2.2, () => prop.bedroll(kit, b, 0x4a5f78));
  put(-94.8, 56, -2.4, () => prop.bedroll(kit, b, 0x7a6a45));
  const log = (x, z, t) => put(x, z, t, () => b.cyl(0x6b4e38, [0, 0.2, 0], 0.21, 2.2, 'x', kit.finish.matte, 9));
  log(-95.4, 51.9, 1.4); log(-97.7, 54, 0.1);
  put(-95.4, 51.6, -PI / 2, () => b.stamp([0, 0.42, 0], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'sit', left: 'hold', right: 'drink', shirt: 0x7c3f38, hat: 0x8a6a45 })));
  put(-97.2, 54, PI, () => b.stamp([0, 0.42, 0], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'sit', left: 'rest', right: 'rest', shirt: 0x4f6a86, vest: 0, hat: 0x3d3027, beard: 0x3a281b })));
  put(-98.2, 54, PI - 0.3, () => b.stamp([0, 0.42, 0], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'sit', left: 'rest', right: 'drink', shirt: 0x8d8468, hat: 0xc2a468 })));
  cow(-100, 48.4, 0.9, { shirt: 0xe6dcc4, vest: 0, apron: 0xe0d6c0, hat: 0x6f5a40, gun: false, left: 'hold', right: 'hip', beard: 0xb8b0a2, hair: 0xb8b0a2 });
  [[-90.5, 45, 0.7, 0x6b3f22], [-88.6, 46.4, 0.5, 0x9a8f82], [-92, 42.8, 0.9, 0x2f2420], [-87.6, 50.2, 2.6, 0x8f6a45]].forEach(([x, z, t, coat], i) => put(x, z, t, () => horse(kit, b, { coat, graze: i % 2 === 0, saddle: i !== 1 })));

  // The ranch in the west
  mount(-133, 25.5, -2.2, { coat: 0x7a4a26 }, { shirt: 0x9a4a38, hat: 0xc2a468, chaps: 0x6b4529 });
  put(-146.6, 25, 0.4, () => buckboard(kit, b, { cargo: 'lumber', color: 0x6d4a30, single: false, driver: null, step: 0 }));
  put(-148.4, 32.5, 1.5, () => prop.laundry(kit, b, 6, 21));
  put(-128.6, 37.5, -0.5, () => prop.outhouse(kit, b));
  put(-130.4, 32, 1.57, () => prop.woodpile(kit, b, 3.6, 5));
  [[-139, 52, 0.7, 0x6b3f22, 1], [-144, 57, 2.4, 0x8f6a45, 1], [-137, 61, -1.2, 0xb59a78, 0], [-134.5, 60.2, -1.4, 0x9c6b3a, 1], [-142, 64.4, 0.2, 0x2f2420, 1]].forEach(([x, z, t, coat, g]) => put(x, z, t, () => horse(kit, b, { coat, graze: !!g, saddle: false, mane: coat === 0xb59a78 ? 0x3a2a22 : 0x20160f })));

  // Riders around the trail herd
  mount(134.4, 4, 2.9, { coat: 0x2f2420, blaze: 0xeee6d6 }, { shirt: 0x8c5b3c, hat: 0xb59a6c, chaps: 0x7a5230, right: 'up' });
  mount(151.5, -8, -2.9, { coat: 0x8f6a45, mane: 0xe0d3b8 }, { shirt: 0x55624a, hat: 0x3d3027, chaps: 0x6b4529 });
  mount(146.5, 25.5, 3.1, { coat: 0x9a8f82, mane: 0x4a4440 }, { shirt: 0x4f6a86, hat: 0x8a6a45, bandana: 0xa3302a });
  mount(140.6, 26.8, 2.8, { coat: 0x6b3f22, socks: 0xd8cfbd }, { shirt: 0x7d7048, hat: 0x5a4a38, beard: 0x3a281b, chaps: 0x7a5230 });
  mount(124.5, -51.8, -1.9, { coat: 0x54331f }, { shirt: 0x7c3f38, hat: 0xc2a468, right: 'point' });

  // At the cattle pens
  cow(102.8, -52.6, 0.4, { shirt: 0x5d6f86, hat: 0x8a6a45, left: 'up', right: 'hip' });
  cow(97.2, -52.8, -0.5, { hat: 0, bowler: 0x5a4a38, coat: 0x6b5a45, shirt: 0xeee7d8, bandana: 0, gun: false, left: 'hold', right: 'stand', moustache: 0x5a4030 });
  cow(82, -75.4, 0.4, { shirt: 0x9a7a4a, vest: 0, hat: 0x3d3027, left: 'hold', right: 'point' });
  cow(90.2, -75.6, -1, { shirt: 0x7c3f38, hat: 0xb59a6c, left: 'belt', right: 'up', chaps: 0x6b4529 });

  // Boot Hill
  for (let i = 0; i < 9; i++) put(107.6 + (i % 5) * 2 + (i > 4 ? 1 : 0), -31.4 + (i > 4 ? 4 : 0), 0.08 * Math.sin(i * 7), () => prop.grave(kit, b, i));
  put(113.4, -28.2, 2.4, () => lady(kit, b, { dress: 0x2b2a2e, trim: 0x4a484c, hat: 0x232226, plume: 0x3a383c, left: 'clasp', right: 'clasp' }));

  // Railroad crew in the yard
  const crew = { hat: 0, cap: 0x35332f, trousers: 0x43566c, gun: false, bandana: 0xa8322c };
  cow(-9.4, -40.4, 0.8, { ...crew, shirt: 0x54708a, vest: 0, left: 'hold', right: 'point' });
  cow(-8.3, -39.6, -2.2, { ...crew, shirt: 0x8c8474, vest: 0x3a3a40, left: 'belt', right: 'hip', moustache: 0x4a3322 });
  cow(-31.5, -73, 2.6, { ...crew, shirt: 0x7a6a55, vest: 0, left: 'up', right: 'stand' });
  cow(44.8, -43.4, -0.4, { ...crew, shirt: 0x54708a, vest: 0, left: 'hold', right: 'hold', cap: 0, hat: 0x8a6a45 });
  cow(47.2, -42.4, -1.8, { ...crew, shirt: 0x9a4a38, vest: 0, left: 'hip', right: 'up', cap: 0, hat: 0x5a4a38, beard: 0x3a281b });
  put(9.4, -36.4, 0.9, () => dog(kit, b, { coat: 0x2b2622 }));
}

// A cowboy races every train along the front of the table, and rides home at a walk.
export function race(kit, b, path) {
  b.move({ does: 'travel', path, ends: 'back', wait: 0.5, speed: 13, pace: 'train', when: 'train', reach: 20, lean: 0.4 }, () =>
    b.move({ does: 'step', joint: 'body', at: [0, 1.1, 0], start: 0.1, angle: 0.075, by: [0, 0.16, 0] }, () => {
      horse(kit, b, { gait: 'gallop', coat: 0x7a4a26, mane: 0x20160f, blaze: 0xeee6d6, socks: 0xd8cfbd, blanket: 0x35506b });
      b.stamp([0, 1.5, -0.06], [0.16, 0, 0], 1, () => cowboy(kit, b, { legs: 'ride', left: 'hold', right: 'rest', shirt: 0xa8483a, vest: 0x2f2822, hat: 0xc2a468, bandana: 0xe6dcc4, chaps: 0x7a5230 }));
    }),
  );
}
// Tumbleweeds hop along with the wind.
export function tumbleweeds(kit, b, paths) {
  const r = kit.random(41), { matte } = kit.finish;
  paths.forEach((path, i) => {
    const size = 0.34 + r() * 0.16, speed = 2.6 + r() * 1.2, y = (p) => kit.y(p[0], p[1]) + size + 0.16;
    b.move({ does: 'travel', path: path.map((p) => [p[0], y(p), p[1]]), ends: 'again', speed, wait: 5 + r() * 9, start: r() }, () =>
      b.move({ does: 'bob', by: [0.05, 0.15, 0], seconds: 1.3 + r() * 0.5 }, () =>
        b.move({ does: 'turn', at: [0, 0, 0], axis: 'x', seconds: (kit.TAU * size) / speed }, () => {
          for (let k = 0; k < 15; k++) {
            const a = r() * kit.TAU, c = r() * 2 - 1, q = Math.sqrt(1 - c * c), at = (t, d) => [Math.cos(a + t) * q * d, c * d, Math.sin(a + t) * q * d];
            b.pipe([0xa8894f, 0x8f7240, 0xb99b60][k % 3], [at(0, size * 0.25), at(0.5, size * 0.85), at(1.1, size), at(1.9, size * 0.8)], 0.014, matte);
          }
        })));
  });
}
// Hawks circle high above the bluff, and beat their wings now and then.
export function hawks(kit, b, list) {
  const { matte } = kit.finish, { T } = kit;
  const wing = new T.BufferGeometry();
  // Two sides of one wing, from the shoulder to the tip
  const v = [[0, 0.02, 0.16], [0, 0.02, -0.2], [0.95, 0, 0.1], [0.85, 0, -0.26], [1.75, 0.02, -0.04], [1.6, 0.02, -0.3]], q = [[0, 2, 1], [2, 3, 1], [2, 4, 3], [4, 5, 3]];
  wing.setAttribute('position', new T.Float32BufferAttribute([...q.flat(), ...q.flatMap(([a, c, d]) => [a, d, c])].flatMap((i) => v[i]), 3));
  wing.computeVertexNormals();
  wing.setAttribute('uv', new T.Float32BufferAttribute(new Array(48).fill(0), 2));
  list.forEach(([x, y, z, rx, rz], i) => {
    const path = Array.from({ length: 90 }, (_, k) => { const a = (k / 90) * kit.TAU; return [x + rx * Math.cos(a), y + 2.4 * Math.sin(a * 2 + i), z + rz * Math.sin(a)]; });
    b.move({ does: 'travel', path, closed: true, speed: (i % 2 ? -1 : 1) * (6.4 + i * 0.5), start: i * 0.37, lean: 2.2, shadow: false }, () => {
      b.ball(0x5a3d26, [0, 0, 0.02], [0.13, 0.12, 0.42], matte);
      b.ball(0xd8c9ae, [0, 0.03, 0.42], [0.09, 0.09, 0.13], matte);
      b.box(0xa65a33, [0, 0, -0.55], [0.34, 0.02, 0.36], matte);
      for (const s of [1, -1]) b.move({ does: 'sway', at: [s * 0.08, 0.02, 0], axis: 'z', angle: s * 0.24, seconds: 1.9 + i * 0.3 }, () => b.add(wing, 0x5a3d26, [s * 0.08, 0.02, 0.06], [1, 1, 1], matte, [0, s > 0 ? 0 : kit.PI, 0.14 * s]));
    });
  });
}
