// Who is out today: the people, horses and wagons of Copper Bluff, and the things around them.
import { cowboy } from './people.js';
import { horse } from './animals.js';
import { thing } from './western.js';
import * as prop from './props.js';

const PI = Math.PI;

// Puts a model where its owner can pick it up later. The colors are for its other parts, by their names.
const cast = (kit) => (model, x, z, turn, color, paints = {}, y) => kit.put(model, { x, z, turn, color, paints, ...(y === undefined ? {} : { y }) });

// "put" draws a prop into the scenery.
export function streetLife(kit, b, put) {
  const who = cast(kit);
  // Traffic on Main Street
  who('stagecoach', 38.16, 29.6, -PI / 2);
  who('sack-wagon', 15.59, 28.2, PI / 2);
  who('hay-wagon', -22.15, 34.2, -PI / 2);
  who('buggy', 64.61, 33.8, -PI / 2);
  who('covered-wagon', -67.37, 31, PI / 2, 0x5f7272, {}, 7.42);
  who('beer-wagon', 25.6, 45.11, PI);
  who('rider', -5, 32.4, PI / 2, 0x8f6a45, { Shirt: 0x7c3f38, Hat: 0x3d3027 });
  who('rider', -3.4, 34.3, PI / 2 + 0.1, 0x2f2420, { Shirt: 0x4f6a86, Hat: 0xc2a468, Chaps: 0x46506a });
  who('rider', 56, 30.4, -PI / 2, 0x9a8f82, { Shirt: 0x55624a, Hat: 0x5a4a38, Chaps: 0x46506a });

  // Horses at the hitching rails
  const rail = (x, z, long, coats) => {
    put(x, z, 0, () => thing.hitch(b, kit, 0, 0, long));
    coats.forEach((coat, i) => who('saddle-horse', x + (i - (coats.length - 1) / 2) * 1.25, z + 1.85, PI + 0.12 * Math.sin(i * 5 + x), coat, { Mane: i % 2 ? 0xd9c9a6 : 0x20160f, Socks: i % 2 ? 0xd8cfbd : coat, Blanket: [0x9c2f26, 0x35506b, 0x8a7a45][i % 3] }));
  };
  rail(-1.2, 25.85, 4.4, [0x6b3f22, 0x8f6a45, 0x2f2420]);
  rail(8.2, 25.85, 4.4, [0x9a8f82, 0x7a4a26, 0x54331f]);
  rail(-13.8, 25.85, 2.8, [0x3a2a22, 0x8f6a45]);
  rail(31.2, 25.85, 2.8, [0x7a4a26]);
  rail(48.6, 25.85, 2.6, [0x54331f]);
  put(24.2, 26.1, 0, () => thing.trough(b, kit, 0, 0, 2.6));
  put(-25.8, 26.2, 0, () => thing.trough(b, kit, 0, 0, 2.6));

  // On foot in the street
  who('lady', 9.2, 31.6, 0.5);
  who('gentleman', 10.4, 31.2, 0.45);
  who('lady-basket', 26.4, 33.2, -1.2);
  who('homesteader', 27.3, 34.2, -1.1, 0x6d7a4a, { Bonnet: 0xf0e8d2 });
  who('marshal', -8.8, 28.4, 0.3);
  who('cowhand', -28.3, 30.2, 1.2);
  who('cowboy', -27.1, 30.5, -1.4, 0x5d6f86, { Hat: 0x3d3027, Vest: 0x7a5230 });
  who('cowboy-drinking', -27.6, 29.2, 0.1);
  who('boy', -15.2, 30.4, 1.3);
  who('girl', -13.9, 30.9, 1.5);
  who('dog', -12.7, 30.7, 1.4);
  who('gentleman', 45.6, 27.4, -0.9, 0x5a4a38, { Bowler: 0x5a4a38 });
  who('lady-waving', 37.4, 26.7, 0.4, 0x5b3f63, { Lace: 0xe9dfc8, Hat: 0x3f2f3a });
  who('lady', 70.2, 28.2, 0.8, 0xb0693f, { Lace: 0xf3ecdb, Hat: 0xe3cf9a, Parasol: 0xe9c9b0 });
  who('girl', 71.2, 28.7, 0.7, 0xe6dcc4);
  who('cowboy-waving', 58.5, 36, 2.6);

  // The medicine show on the open ground across from the saloon
  who('medicine-show', 4.73, 46.07, PI / 2);
  who('lady-hat', 1.2, 50.2, PI + 0.6, 0x7d5a72, { Lace: 0xefe4cc });
  who('cowboy', 2.2, 50.9, PI + 0.2, 0x8c5b3c);
  who('gentleman', 3.1, 50.2, PI, 0x3a3f4a);
  who('homesteader', 4.2, 50.7, PI - 0.2, 0x4a6b5a);
  who('cowboy', 5.3, 50.0, PI - 0.5, 0x4f6a86, { Hat: 0x3d3027 });
  who('gentleman', 6.2, 50.9, PI - 0.6, 0x5a4a38, { Bowler: 0x3d3027 });
  who('lady-hat', 2.9, 52, PI + 0.1, 0x9a5a3c, { Lace: 0xefe4cc, Hat: 0x6b4a34 });
  who('cowboy-drinking', 4.8, 52, PI - 0.25, 0x7d7048, { Hat: 0xc2a468 });
  who('boy', 3.7, 49.2, PI, 0x8a4a34);

  // Around the well
  put(-10, 45, 0.3, () => prop.well(kit, b));
  who('homesteader', -8.4, 45.7, -1.9);
  who('homesteader', -11.4, 46.4, 2.4, 0x55687c, { Bonnet: 0xd8c4a4 });

  // The horse corral
  who('rider', -34, 53, 0.9, 0x9c6b3a, { Shirt: 0x3f5f78, Chaps: 0x8a6a42, Hat: 0x3d3027 });
  for (const [x, z, t, coat, graze] of [[-39.5, 49, 0.6, 0x54331f, 1], [-28.5, 48.5, -1.1, 0x9a8f82, 0], [-41, 57.5, 2.2, 0x2f2420, 0], [-27.6, 57.8, -2.3, 0x8f6a45, 1], [-30.4, 58.6, 1.8, 0x6b3f22, 0], [-38.4, 51.6, 1.2, 0xb59a78, 0]]) who(graze ? 'horse-grazing' : 'horse', x, z, t, coat);
  who('cowboy-fence', -24.2, 52.6, -PI / 2);
  who('cowboy-fence', -24.2, 54.1, -PI / 2, 0x8d8468, { Hat: 0x5a4a38, Vest: 0x8d8468 });

  // Behind the shops
  for (const [x, z, t] of [[-21, 3, 0.2], [2, 2.2, 0], [31, 1.8, 0.1], [51, 2.6, -0.1], [75, 1.5, 0.15]]) put(x, z, t, () => prop.outhouse(kit, b));
  put(9.5, 2.6, 0.05, () => prop.laundry(kit, b, 6.4, 3));
  put(38, 2.2, -0.04, () => prop.laundry(kit, b, 7.4, 8));
  put(88.4, 6.6, 0.1, () => prop.laundry(kit, b, 5, 12));
  who('homesteader', 11.4, 3.9, PI, 0x8a6f52);
  who('lady-basket', 35.6, 3.6, 2.6, 0x6b5a6e, { Lace: 0xf0e9da });
  put(-9.5, 7.2, 0.1, () => prop.woodpile(kit, b, 3.6, 5));
  put(18, 5.2, 0, () => prop.woodpile(kit, b, 4.4, 5));
  put(62, 6.8, 0.1, () => prop.woodpile(kit, b, 3, 4));
  put(24.5, 5.8, 0.8, () => { for (const [x, z, y] of [[0, 0, 0], [0.75, 0.1, 0], [0.35, 0.05, 0.92], [1.5, 0.3, 0]]) thing.barrel(b, kit, x, y, z); });
  put(-3.4, 5.6, 0, () => { for (const [x, z, y] of [[0, 0, 0], [0.7, 0, 0], [0.3, 0.7, 0], [0.4, 0.2, 0.9]]) thing.barrel(b, kit, x, y, z, 1.05); });
  who('buckboard', -37.61, 3.4, 1.57);

  // Church and home
  who('lady-hat', 93.4, 24.4, 0.6);
  who('gentleman', 92.3, 24.1, 0.9);
  who('girl', 94.5, 24.9, 0.3, 0xf0e8d2);
  who('homesteader', 90.2, 60.2, 2.6, 0x6d7a4a, { Apron: 0xf0e9da });
}

export function depotLife(kit, b, put, y) {
  const all = cast(kit), who = (model, x, z, turn, color, paints) => all(model, x, z, turn, color, paints, y);
  who('lady', 37.2, 65.6, 0.2, 0x8a3c44, { Hat: 0x4a3530 });
  who('lady-hat', 38.7, 65, -0.4, 0x5f7a70);
  who('girl', 39.8, 65.7, 0.1, 0xefe4cc);
  who('gentleman', 43.4, 65.3, 0.3, 0x3f4048, { Vest: 0x6b5a45 });
  who('stationmaster', 48.8, 65.9, -0.2);
  who('cowhand', 54.2, 64.6, 0.8, 0x9a7a4a, { Hat: 0xb59a6c, Chaps: 0x6b4529 });
  who('cowboy-drinking', 55.6, 65.1, -0.9, 0x4f6a86, { Hat: 0x3d3027 });
  who('lady-hat', 29.4, 65.3, 0.3, 0x4a5f78, { Lace: 0xe9dfc8, Hat: 0x6b3f3a });
  who('lady-waving', 57.4, 66.2, -0.3);
  who('baggage-cart', 32.4, 63.7, PI / 2 + 0.1);
  who('baggage-cart', 59.84, 63.87, PI / 2 - 0.15);
  who('railwayman', 30.1, 63.8, PI / 2, 0x5a2a22, { Cap: 0x5a2a22, Trousers: 0x3a3a40 });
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
  const who = cast(kit);
  // The camp west of the canyon
  who('chuckwagon', -100.65, 45.14, 0.5);
  put(-97.5, 51.5, 0.2, () => prop.campfire(kit, b));
  put(-103.4, 53.4, 1.2, () => prop.bedroll(kit, b));
  put(-101.6, 56, 2.2, () => prop.bedroll(kit, b, 0x4a5f78));
  put(-94.8, 56, -2.4, () => prop.bedroll(kit, b, 0x7a6a45));
  who('cowboy-campfire', -95.4, 51.6, -PI / 2);
  who('cowboy-campfire', -97.1, 54, PI, 0x4f6a86, { Vest: 0x4f6a86, Hat: 0x3d3027 });
  who('cowboy-campfire', -98.4, 53.9, PI - 0.3, 0x8d8468, { Hat: 0xc2a468 });
  who('camp-cook', -97.4, 48.9, 0.9);
  for (const [x, z, t, coat, model] of [[-90.5, 45, 0.7, 0x6b3f22, 'horse-grazing'], [-88.6, 46.4, 0.5, 0x9a8f82, 'horse'], [-92, 42.8, 0.9, 0x2f2420, 'horse-grazing'], [-87.6, 50.2, 2.6, 0x8f6a45, 'saddle-horse']]) who(model, x, z, t, coat);

  // The ranch in the west
  who('rider', -133, 25.5, -2.2, 0x7a4a26, { Shirt: 0x9a4a38, Hat: 0xc2a468, Chaps: 0x6b4529 });
  who('lumber-wagon', -148.6, 24.4, 0.4);
  put(-148.4, 32.5, 1.5, () => prop.laundry(kit, b, 6, 21));
  put(-128.6, 37.5, -0.5, () => prop.outhouse(kit, b));
  put(-130.4, 32, 1.57, () => prop.woodpile(kit, b, 3.6, 5));
  for (const [x, z, t, coat, graze] of [[-139, 52, 0.7, 0x6b3f22, 1], [-144, 57, 2.4, 0x8f6a45, 1], [-137, 61, -1.2, 0xb59a78, 0], [-134.5, 60.2, -1.4, 0x9c6b3a, 1], [-142, 64.4, 0.2, 0x2f2420, 1]]) who(graze ? 'horse-grazing' : 'horse', x, z, t, coat, { Mane: graze ? 0x20160f : 0x3a2a22 });

  // Riders around the trail herd
  who('rider', 134.4, 4, 2.9, 0x2f2420, { Shirt: 0x8c5b3c, Hat: 0xb59a6c });
  who('rider', 151.5, -8, -2.9, 0x8f6a45, { Shirt: 0x55624a, Hat: 0x3d3027, Chaps: 0x6b4529 });
  who('rider', 146.5, 25.5, 3.1, 0x9a8f82, { Shirt: 0x4f6a86, Hat: 0x8a6a45, Chaps: 0x46506a });
  who('rider', 140.6, 26.8, 2.8, 0x6b3f22, { Shirt: 0x7d7048, Hat: 0x5a4a38 });
  who('rider', 124.5, -51.8, -1.9, 0x54331f, { Shirt: 0x7c3f38, Hat: 0xc2a468, Chaps: 0x46506a });

  // At the cattle pens
  who('cowboy-waving', 102.8, -52.6, 0.4, 0x5d6f86, { Hat: 0x8a6a45 });
  who('gentleman', 97.2, -52.8, -0.5, 0x6b5a45, { Bowler: 0x5a4a38 });
  who('cowhand', 82, -75.4, 0.4, 0x9a7a4a, { Hat: 0x3d3027 });
  who('cowboy-waving', 90.2, -75.6, -1, 0x7c3f38);

  // Boot Hill
  for (let i = 0; i < 9; i++) put(107.6 + (i % 5) * 2 + (i > 4 ? 1 : 0), -31.4 + (i > 4 ? 4 : 0), 0.08 * Math.sin(i * 7), () => prop.grave(kit, b, i));
  who('lady-hat', 113.4, -28.2, 2.4, 0x2b2a2e, { Lace: 0x4a484c, Hat: 0x232226, Feathers: 0x3a383c });

  // Railroad crew in the yard
  who('railwayman', -9.4, -40.4, 0.8);
  who('railwayman', -8.3, -39.6, -2.2, 0x8c8474);
  who('railwayman', -31.5, -73, 2.6, 0x7a6a55);
  who('railwayman', 44.8, -43.4, -0.4, 0x54708a, { Cap: 0x5a4a38 });
  who('cowboy-waving', 47.2, -42.4, -1.8, 0x9a4a38, { Hat: 0x5a4a38 });
  who('dog', 9.4, -36.4, 0.9, 0x2b2622);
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
