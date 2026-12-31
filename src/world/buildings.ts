import { courses, curtains, limewash, pane, roofTiles, sillWood, upright } from './joinery.ts';
import { site } from './sites.ts';
import * as T from 'three';
import type { Vent } from '../motion/drift.ts';
import {
  Batch,
  PI,
  TAU,
  blackIron,
  lettering,
  matte,
  metal,
  petals,
  random,
  satin,
  signs,
  texture,
} from '../render/kit.ts';
import { granules, masonry } from './materials.ts';
import { height, cottages } from './fields.ts';

const wood = 0x613a24,
  oak = 0x96623d,
  beam = 0x462e21,
  cream = 0xf5dfb2,
  ivory = 0xf8edcc,
  bottle = 0x254338;
const plasterTex = granules(119);
plasterTex.repeat.set(3, 2);
const plaster = new T.MeshStandardMaterial({
  map: plasterTex,
  bumpMap: plasterTex,
  bumpScale: 0.018,
  roughness: 0.91,
  vertexColors: true,
});
const brick = masonry(11, 7);
const stoneTex = granules(373);
const limestone = new T.MeshStandardMaterial({
  map: stoneTex,
  bumpMap: stoneTex,
  bumpScale: 0.305,
  vertexColors: true,
  roughness: 0.964,
});
export { pane, plaster, limestone, brick, roofTiles };
export { interior } from './joinery.ts';
export const facade = limewash(plasterTex);

function windowBox(
  b: Batch,
  x: number,
  y: number,
  z: number,
  sign: number,
  shutter: number,
  rnd: () => number,
  flowers: boolean,
) {
  b.box(beam, [x, y, z], [1.381, 1.874, 0.17], upright);
  b.box(ivory, [x, y, z + sign * 0.095], [1.203, 1.674, 0.115]);
  b.box(0xffffff, [x, y, z + sign * 0.148], [1.075, 1.536, 0.062], rnd() > 0.22 ? curtains : pane);
  b.box(cream, [x, y, z + sign * 0.19], [0.05, 1.59, 0.065]);
  b.box(0xdac29a, [x, y + 0.968, z + 0.086 * sign], [1.572, 0.152, 0.277], limestone);
  b.box(0x877059, [x, y + 0.91, z + 0.153 * sign], [1.492, 0.043, 0.194]);
  for (const a of [-1, 1]) {
    b.box(cream, [x, y + a * 0.293, z + sign * 0.184], [1.081, 0.047, 0.067]);
    const sx = x + a * 0.937;
    b.box(0x171915, [sx, y, z + 0.089 * sign], [0.426, 1.738, 0.094]);
    for (const f of [-1, 1]) {
      b.box(shutter, [sx + f * 0.19, y, z + 0.126 * sign], [0.065, 1.78, 0.11], upright);
      b.box(shutter, [sx, y + f * 0.806, z + 0.131 * sign], [0.409, 0.141, 0.113], satin);
      b.box(
        0x25231d,
        [sx - a * 0.07, y + f * 0.673, z + 0.192 * sign],
        [0.364, 0.049, 0.039],
        blackIron,
      );
      b.cyl(0x554937, [sx - a * 0.248, y + f * 0.666, z + 0.165 * sign], 0.03, 0.142, 'y', blackIron, 7);
    }
    for (let i = 0; i < 12; i++)
      b.box(shutter, [sx, y - 0.682 + i * 0.124, z + 0.146 * sign], [0.329, 0.112, 0.053], satin, [
        -sign * 0.406,
        0,
        0,
      ]);
    b.box(wood, [x + a * 0.655, y, z + 0.124 * sign], [0.075, 1.792, 0.108], upright);
    b.box(0xab967a, [x + a * 0.519, y - 1.11, z + 0.114 * sign], [0.207, 0.185, 0.21], limestone);
  }
  b.box(0xbda991, [x, y - 0.998, z + sign * 0.093], [1.578, 0.149, 0.395], limestone);
  b.box(0xe4cba3, [x, y - 0.94, z + 0.145 * sign], [1.639, 0.066, 0.379], limestone);
  if (flowers) {
    b.box(wood, [x, y - 0.816, z + sign * 0.393], [1.439, 0.271, 0.311], sillWood);
    b.box(oak, [x, y - 0.707, z + 0.393 * sign], [1.483, 0.072, 0.355], sillWood);
    for (const f of [-1, 1])
      b.box(0x31332a, [x + 0.526 * f, y - 0.882, z + 0.419 * sign], [0.067, 0.229, 0.331], blackIron);
    for (let i = 0; i < 23; i++) {
      const a = x + rnd() * 1.34 - 0.67,
        h = y - 0.733 + rnd() * 0.187;
      const zz = z + sign * (0.443 + rnd() * 0.171);
      b.stone(0x343e1a, [a, h - 0.048, zz], [0.129, 0.119, 0.122]);
      for (let j = 0; j < 3; j++) {
        const t = rnd() * TAU;
        b.stone(
          rnd() < 0.5 ? 0x688039 : 0x426221,
          [a + 0.097 * Math.sin(t), h + 0.103 * Math.cos(t), zz + 0.091 * sign],
          [0.049, 0.11, 0.029],
          matte,
          [rnd() * 0.91, 0, -t],
        );
      }
      if (rnd() < 0.76) {
        const pigment = rnd() < 0.81 ? 0xc42419 : 0xfc7661;
        for (let j = 0; j < 4; j++)
          b.stone(
            j === 1 ? 0xed4230 : pigment,
            [a + 0.044 * Math.sin(j * 1.57), h + 0.057 + 0.045 * Math.cos(j * 1.57), zz + 0.154 * sign],
            [0.043, 0.044, 0.035],
            petals,
          );
        b.stone(0xf19c55, [a, h + 0.057, zz + 0.173 * sign], [0.022, 0.025, 0.023], petals);
      }
    }
  }
}

function door(b: Batch, x: number, z: number, s: number) {
  b.box(beam, [x, 1.32, z], [1.632, 2.695, 0.18]);
  b.box(wood, [x, 1.232, z + s * 0.115], [1.402, 2.465, 0.112], upright);
  b.box(0xcab08a, [x, 2.701, z + s * 0.037], [1.826, 0.184, 0.333], limestone);
  b.box(0x6a442c, [x, 2.606, z + s * 0.081], [1.715, 0.057, 0.339], sillWood);
  b.box(0xffffff, [x, 1.718, z + s * 0.181], [1.164, 1.219, 0.071], pane);
  for (const f of [-1, 1]) {
    b.box(oak, [x + 0.278 * f, 1.718, z + s * 0.219], [0.042, 1.247, 0.037]);
    b.box(oak, [x, 1.718 + 0.226 * f, z + s * 0.219], [1.19, 0.052, 0.059]);
    b.box(beam, [x + 0.294 * f, 0.563, z + s * 0.19], [0.508, 0.721, 0.067], upright);
    b.box(oak, [x + 0.294 * f, 0.563, z + s * 0.217], [0.418, 0.637, 0.053], upright);
    b.box(wood, [x + 0.294 * f, 0.563, z + s * 0.24], [0.372, 0.589, 0.053], upright);
    b.box(wood, [x + f * 0.762, 1.304, z + s * 0.125], [0.099, 2.577, 0.211], upright);
    b.box(0xcab08a, [x + f * 0.795, 0.27, z + s * 0.07], [0.219, 0.54, 0.32], limestone);
  }
  b.box(oak, [x, 1.014, z + s * 0.199], [1.375, 0.126, 0.086], sillWood);
  b.box(0xa87236, [x + 0.561, 1.02, z + s * 0.249], [0.101, 0.21, 0.023], metal);
  b.cyl(0x33211a, [x + 0.561, 0.963, z + s * 0.268], 0.017, 0.02, 'z', matte, 8);
  b.ball(0xd19a4d, [x + 0.561, 1.034, z + s * 0.266], [0.061, 0.063, 0.071], metal);
  b.box(0x92755a, [x, 0.077, z + s * 0.407], [1.873, 0.154, 0.803]);
}

// Over the pots of the chimney that "roof" builds
export const pots = (w: number, d: number, h: number, z = 0): Vent[] => [
  { smoke: [w * 0.294, h + d * 0.5 * Math.tan(0.565) + 1.8, z - 0.807], size: 0.55, height: 4.8, drift: 3 },
];
export function roof(
  b: Batch,
  w: number,
  d: number,
  h: number,
  paint: number,
  chimney = true,
  wall = cream,
) {
  const pitch = 0.565,
    half = d / 2 + 0.781,
    span = half / Math.cos(pitch),
    crest = h + d * 0.5 * Math.tan(pitch);
  const gable = new T.Shape();
  gable.moveTo(-d / 2, 0);
  gable.lineTo(d / 2, 0);
  gable.lineTo(0, crest - h);
  gable.closePath();
  const g = new T.ExtrudeGeometry(gable, { depth: w, bevelEnabled: false });
  b.add(g, wall, [-w / 2, h, 0], [1, 1, 1], matte, [0, PI / 2, 0]);
  for (const s of [-1, 1]) {
    const center = crest - half * Math.tan(pitch) * 0.5;
    b.box(wood, [0, center, (s * half) / 2], [w + 1.311, 0.242, span], matte, [s * pitch, 0, 0]);
    const face = courses(w + 1.37, span + 0.11, s);
    b.add(face, paint, [0, center + 0.159, (s * half) / 2], [1, 1, 1], roofTiles, [
      s * pitch - PI / 2,
      0,
      0,
    ]);
    for (const f of [-1, 1]) {
      b.box(beam, [f * (w / 2 + 0.663), center, (s * half) / 2], [0.139, 0.304, span + 0.18], matte, [
        s * pitch,
        0,
        0,
      ]);
      b.box(
        0xb99562,
        [f * (w / 2 + 0.744), center, (s * half) / 2],
        [0.031, 0.066, span + 0.178],
        matte,
        [s * pitch, 0, 0],
      );
    }
    for (let i = -Math.floor(w * 0.5); i <= w * 0.5; i++)
      b.box(beam, [i, center - 0.163, (s * half) / 2], [0.128, 0.162, span], matte, [s * pitch, 0, 0]);
    b.cyl(
      0x66544a,
      [0, crest - half * Math.tan(pitch), s * (half + 0.071)],
      0.116,
      w + 1.61,
      'x',
      blackIron,
      10,
    );
    b.cyl(
      0x745a45,
      [-w * 0.5 + 0.17, h * 0.483, s * (d / 2 + 0.184)],
      0.081,
      h * 0.956,
      'y',
      blackIron,
      9,
    );
    b.pipe(
      0x705541,
      [
        [-w * 0.5 + 0.17, h - 0.542, s * (half + 0.071)],
        [-w * 0.5 + 0.17, h - 0.81, s * (half + 0.017)],
        [-w * 0.5 + 0.17, h - 1.11, s * (d / 2 + 0.184)],
        [-w * 0.5 + 0.17, h - 1.34, s * (d / 2 + 0.184)],
      ],
      0.081,
      blackIron,
    );
    // Boarded gable, attic window and barge beams.
    b.box(wood, [s * (w * 0.5 + 0.051), h, 0], [0.147, 0.231, d]);
    b.box(beam, [s * (w * 0.5 + 0.108), h + (crest - h) * 0.42, 0], [0.176, (crest - h) * 0.85, 0.163]);
    for (const f of [-1, 1])
      b.box(wood, [s * (w * 0.5 + 0.079), h + 0.416, f * 0.975], [0.15, 0.85, 0.132]);
    b.cyl(beam, [s * (w * 0.5 + 0.212), h + 0.836, 0], 0.399, 0.121, 'x', satin, 24);
    b.cyl(0xffffff, [s * (w * 0.5 + 0.286), h + 0.836, 0], 0.288, 0.057, 'x', pane, 24);
    b.box(cream, [s * (w * 0.5 + 0.326), h + 0.836, 0], [0.048, 0.587, 0.052]);
    b.box(cream, [s * (w * 0.5 + 0.326), h + 0.836, 0], [0.048, 0.052, 0.579]);
  }
  const caps = Math.ceil((w + 1.49) / 0.442),
    length = (w + 1.49) / caps;
  for (let i = 0; i < caps; i++) {
    const x = (i + 0.5 - caps / 2) * length;
    b.cyl(paint, [x, crest + 0.157, 0], 0.18, length + 0.004, 'x', matte, 10, 0.153);
    b.cyl(paint, [x + length * 0.422, crest + 0.157, 0], 0.192, 0.057, 'x', matte, 10);
  }
  if (!chimney) return;
  const x = w * 0.294,
    z = -0.807,
    rn = random(Math.round(1000 * w));
  b.box(0x967965, [x, crest - 0.017, z], [0.814, 2.4, 0.74], limestone);
  for (let j = 0; j < 12; j++)
    for (const s of [-1, 1]) {
      const y = crest - 0.637 + j * 0.155;
      const tone = () => new T.Color(0xa04d2c).multiplyScalar(0.65 + rn() * 0.61);
      b.box(
        tone(),
        [x + s * 0.21, y, z + s * (j % 2 ? 0.162 : -0.162)],
        [0.403, 0.141, 0.434],
        limestone,
      );
      b.box(
        tone(),
        [x + s * 0.21, y, z - s * (j % 2 ? 0.224 : -0.224)],
        [0.404, 0.141, 0.301],
        limestone,
      );
    }
  b.box(0x6d4a39, [x, crest + 1.142, z], [0.918, 0.083, 0.859]);
  b.box(0x8c4a31, [x, crest + 1.236, z], [1.048, 0.136, 0.979], limestone);
  b.box(0x563e32, [x, crest + 1.336, z], [1.092, 0.088, 1.027], limestone);
  for (const s of [-1, 1]) {
    const u = x + s * 0.226;
    b.cyl(0x7d4230, [u, crest + 1.532, z], 0.17, 0.339, 'y', matte, 12, 0.135);
    b.cyl(0x663425, [u, crest + 1.684, z], 0.163, 0.098, 'y', matte, 12);
    b.cyl(0x241d19, [u, crest + 1.735, z], 0.116, 0.01, 'y', matte, 12);
  }
}

const clockMat = new T.MeshStandardMaterial({
  map: texture(256, 256, (c) => {
    c.fillStyle = '#fff5cb';
    c.beginPath();
    c.arc(128, 128, 126, 0, TAU);
    c.fill();
    c.fillStyle = '#151716';
    c.translate(128, 128);
    for (let i = 0; i < 60; i++) {
      c.rotate(TAU / 60);
      c.fillRect(-2, -112, i % 5 === 0 ? 7 : 2, i % 5 === 0 ? 21 : 8);
    }
    c.rotate(1.05);
    c.fillRect(-5, -87, 10, 101);
    c.rotate(-2);
    c.fillRect(-7, -57, 14, 68);
  }),
  alphaTest: 0.5,
  roughness: 0.61,
});
function stationDetails(b: Batch, w: number, d: number) {
  const z = d / 2;
  const rn = random(7743);
  // Dressed stone quoins and the corrugated zinc roof over the waiting bench.
  for (const s of [-1, 1]) {
    // Two iron sconces are attached to the booking hall, so they follow a
    // moved station. Each uses the existing glass and iron finishes.
    const post = 1.266 * s;
    b.box(iron, [post, 2.571, z + 0.109], [0.155, 0.327, 0.13], blackIron);
    b.pipe(
      iron,
      [
        [post, 2.542, z + 0.121],
        [post, 2.818, z + 0.251],
        [post, 2.832, z + 0.554],
        [post, 2.701, z + 0.626],
      ],
      0.031,
      blackIron,
    );
    b.cyl(iron, [post, 2.674, z + 0.626], 0.211, 0.159, 'y', blackIron, 8, 0.066);
    b.cyl(0xffdfac, [post, 2.477, z + 0.626], 0.104, 0.256, 'y', satin, 8, 0.157);
    b.cyl(iron, [post, 2.339, z + 0.626], 0.119, 0.061, 'y', blackIron, 8);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      b.rod(
        iron,
        [post + 0.101 * Math.cos(a), 2.341, z + 0.626 + 0.101 * Math.sin(a)],
        [post + 0.155 * Math.cos(a), 2.605, z + 0.626 + 0.155 * Math.sin(a)],
        0.012,
        blackIron,
        5,
      );
    }
    for (const f of [-1, 1])
      for (let i = 0; i < 17; i++) {
        const colour = new T.Color(0xcdad83).multiplyScalar(0.861 + rn() * 0.564);
        b.box(
          colour,
          [s * (w * 0.5 - 0.087), 0.209 + i * 0.404, f * (d * 0.5 - 0.029)],
          [i % 2 ? 0.498 : 0.736, 0.385, i % 2 ? 0.617 : 0.421],
          limestone,
        );
      }
    const bx = (s < 0 ? 4.387 : 4.133) * s;
    for (const u of [-1, 1]) {
      const x = bx + u * 1.272;
      b.box(wood, [x, 2.629, z + 0.26], [0.114, 1.021, 0.151]);
      b.box(wood, [x, 2.929, z + 0.869], [0.098, 0.124, 1.746], matte, [0.19, 0, 0]);
      b.box(wood, [x, 2.518, z + 0.824], [0.079, 0.092, 1.24], matte, [-0.557, 0, 0]);
      b.cyl(0x756459, [x, 2.246, z + 0.391], 0.046, 0.169, 'y', metal);
    }
    b.box(0x66544a, [bx, 3.027, z + 0.94], [3.283, 0.089, 1.909], blackIron, [0.19, 0, 0]);
    for (let i = 0; i < 19; i++)
      b.box(
        0x917d67,
        [bx - 1.63 + i * 0.181, 3.094, z + 0.94],
        [0.037, 0.039, 1.948],
        blackIron,
        [0.19, 0, 0],
      );
    b.cyl(0x785943, [bx, 2.857, z + 1.903], 0.058, 3.39, 'x', blackIron, 10);
  }
  for (const s of [-1, 1]) {
    b.box(wood, [0, 3.346, s * (z + 0.128)], [4.693, 0.882, 0.206], sillWood);
    b.box(wood, [s * (w * 0.5 + 0.068), 3.29, 0], [0.177, 0.872, 4.768], sillWood);
    b.plane(
      0xffffff,
      [0, 3.346, s * (z + 0.244)],
      4.571,
      0.746,
      lettering(signs.station, '#fff8de', '#193932'),
      [0, s < 0 ? PI : 0, 0],
    );
    b.plane(
      0xffffff,
      [s * (w / 2 + 0.168), 3.29, 0],
      4.63,
      0.762,
      lettering(signs.station, '#fffbde', '#193932'),
      [0, (s * PI) / 2, 0],
    );
    b.box(wood, [s * (w / 2 + 0.052), 4.217, 0], [0.142, 0.205, d]);
    for (let i = -1; i <= 1; i++) {
      b.box(beam, [s * (w / 2 + 0.066), 5.58, i * 2.661], [0.182, 2.742, 0.138]);
    }
    for (const f of [-1, 1]) {
      const x = s * (w / 2 + 0.095),
        yy = f === 1 ? 5.491 : 1.591;
      for (const u of [-1, 1]) {
        const v = u * 1.672;
        b.box(wood, [x, yy, v], [0.122, 1.85, 1.338]);
        b.box(0xffffff, [x + s * 0.083, yy, v], [0.079, 1.61, 1.127], pane);
        b.box(cream, [x + s * 0.139, yy, v], [0.048, 1.649, 0.062]);
        b.box(cream, [x + s * 0.139, yy + 0.192, v], [0.053, 0.066, 1.139]);
        b.box(0xb19c7e, [x + s * 0.094, yy - 0.936, v], [0.33, 0.142, 1.426]);
      }
    }
  }
  b.cyl(iron, [-3.672, 4.29, z + 0.758], 0.044, 1.468, 'z', blackIron);
  b.cyl(iron, [-3.672, 3.919, z + 1.36], 0.512, 0.297, 'x', blackIron, 32);
  for (const s of [-1, 1])
    b.ring(0xc38f4b, [-3.672 + 0.158 * s, 3.919, z + 1.36], 0.473, 0.022, 'x', metal);
  for (const s of [-1, 1])
    b.plane(0xffffff, [-3.672 + 0.161 * s, 3.919, z + 1.36], 0.942, 0.942, clockMat, [
      0,
      (s * PI) / 2,
      0,
    ]);
  for (let i = 0; i < 3; i++) {
    const x = -2.21 + i * 0.416;
    b.box(0x453526, [x, 1.739, z + 0.176], [0.39, 0.75, 0.064]);
    b.box(i === 2 ? 0xd4a43c : 0xeddbab, [x, 1.739, z + 0.221], [0.343, 0.669, 0.017]);
    for (let j = 0; j < 6; j++) b.box(0x8d734d, [x, 1.92 - 0.068 * j, z + 0.232], [0.25, 0.022, 0.013]);
  }
}
const iron = 0x262721;

function millWindow(b: Batch) {
  b.box(beam, [0, 0, 0.048], [2.001, 1.472, 0.17], upright);
  b.box(0xffffff, [0, 0, 0.14], [1.776, 1.242, 0.077], pane);
  for (let i = -1; i <= 1; i++) b.box(oak, [0.437 * i, 0, 0.19], [0.04, 1.271, 0.052], upright);
  for (const s of [-1, 1]) {
    b.box(oak, [0, s * 0.207, 0.19], [1.844, 0.053, 0.058], sillWood);
    b.box(wood, [0, s * 0.702, 0.137], [2.104, 0.117, 0.305], sillWood);
  }
}
export function build(
  w: number,
  d: number,
  storeys: number,
  wall: number,
  tile: number,
  shutter: number,
  isStation = false,
) {
  const b = new Batch(),
    rng = random(Math.floor(w * 11131)),
    h = storeys === 1 ? 3.82 : 7.09;
  b.box(wall, [0, h / 2, 0], [w, h, d], facade);
  b.box(0xb69b77, [0, -0.389, 0], [w + 0.325, 1.53, d + 0.275], brick);
  for (const s of [-1, 1]) {
    b.box(beam, [0, h - 0.242, (s * d) / 2], [w + 0.08, 0.24, 0.218], sillWood);
    for (const f of [-1, 1])
      b.box(wood, [f * (w / 2 - 0.057), h / 2, (s * d) / 2], [0.193, h, 0.209], upright);
    door(b, 0, (s * d) / 2, s);
    if (!isStation) {
      for (const row of storeys === 1 ? [1.724] : [1.724, 5.49]) {
        for (const f of [-1, 1]) {
          b.stamp([s * w * 0.5, row, f * d * 0.233], (s * PI) / 2, [0.845, 0.95, 1], () =>
            windowBox(b, 0, 0, 0, 1, shutter, rng, false),
          );
        }
      }
      if (storeys === 2) {
        b.box(beam, [s * w * 0.5, 4.217, 0], [0.212, 0.211, d + 0.075], sillWood);
        b.box(wood, [s * (w * 0.5 + 0.047), 5.562, 0], [0.177, 2.77, 0.165], upright);
      }
    }
    for (const f of [-1, 1]) {
      windowBox(b, f * w * 0.338, 1.72, (s * d) / 2, s, shutter, rng, false);
      if (storeys === 2) windowBox(b, f * w * 0.338, 5.51, (s * d) / 2, s, shutter, rng, s > 0);
    }
    if (storeys === 2) {
      windowBox(b, 0, 5.51, (s * d) / 2, s, shutter, rng, s > 0);
      b.box(beam, [0, 4.217, (s * d) / 2], [w + 0.174, 0.21, 0.237], sillWood);
      for (const f of [-1, 1]) {
        b.box(wood, [f * w * 0.17, 5.6, (s * d) / 2], [0.137, 2.68, 0.243], upright);
        if (!isStation) {
          const dz = s * (d * 0.5 + 0.071);
          b.box(wood, [f * w * 0.322, 3.937, dz], [0.132, 2.922, 0.097], upright, [0, 0, f * 1.35]);
          b.box(wood, [f * w * 0.154, 3.458, dz], [0.154, 1.746, 0.135], upright, [0, 0, -f * 0.504]);
        }
      }
    }
  }
  roof(b, w, d, h, tile, true, wall);
  if (isStation) stationDetails(b, w, d);
  return b;
}

export function buildings(scene: T.Scene) {
  const depot = build(12.55, 7.04, 2, 0xffedc9, 0xb74922, bottle, true).build(
    scene,
    'Falkenried station',
  );
  depot.position.set(6, 1.018, 20.78);
  depot.userData.vents = pots(12.55, 7.04, 7.09);
  const sites = [site(depot, 'station-1', 'station')];
  const b = new Batch(),
    rn = random(336);
  b.box(0xb0a18a, [2, 0.371, 23.41], [39.635, 1.18, 14.272], brick);
  b.box(0xb3a38b, [2, 0.955, 23.41], [39.762, 0.115, 14.31], plaster);
  for (let i = 0; i < 39; i++)
    for (let j = 0; j < 6; j++) {
      const c = new T.Color(0xcbb698).multiplyScalar(0.766 + rn() * 0.352);
      b.box(c, [-17 + i, 1.015, 24.974 + j * 0.954], [0.984, 0.022, 0.94], limestone);
    }
  for (let i = 0; i < 56; i++) {
    const cap = new T.Color(0xdac6a6).multiplyScalar(0.721 + rn() * 0.491);
    b.round(cap, [-17.536 + i * 0.71, 0.961, 30.493], [0.695, 0.163, 0.624], 0.022, limestone);
    for (let j = 0; j < 4; j++) {
      const c = new T.Color(0xb59f7e)
        .lerp(new T.Color(0x897957), j * 0.156)
        .multiplyScalar(0.676 + rn() * 0.681);
      b.round(
        c,
        [-17.536 + i * 0.71 + (j % 2 ? 0.343 : 0), 0.767 - j * 0.226, 30.559 + rn() * 0.022],
        [0.699, 0.219, 0.249],
        0.02,
        limestone,
      );
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      b.box(
        0xa59681,
        [2 + s * (20.06 + i * 0.36), 0.395 - i * 0.097, 28.6],
        [0.37, 1.047 - 0.195 * i, 3.866],
      );
    }
    if (s > 0)
      for (let i = 0; i < 4; i++)
        b.box(0x948872, [6, 0.41 - i * 0.118, 16.08 - 0.42 * i], [4.4, 1.094 - i * 0.232, 0.418]);
  }
  b.build(scene, 'Platform');
  for (const [i, item] of cottages.entries()) {
    const { x, z, w, d, yaw, h, wall, tile } = item;
    const y = height(x, z);
    const cottage = build(w, d, h, wall, tile, 0x405336);
    cottage.box(0xab9987, [0, -1.513, 0], [w + 0.211, 2.932, d + 0.187], brick);
    const house = cottage.build(scene, 'Hillside cottage');
    house.position.set(x, y + 0.31, z);
    house.rotation.y = yaw;
    house.userData.vents = pots(w, d, h === 1 ? 3.82 : 7.09);
    sites.push(site(house, 'house-' + (i + 1), h === 1 ? 'cottage' : 'house', wall));
  }
  const store = new Batch();
  store.box(0xb6ab8e, [15, 0.513, -20.777], [19, 1.345, 8.084], brick);
  store.build(scene, 'Loading dock');
  store.box(0x5c3522, [15, 3.238, -19.94], [12, 4.147, 5.916]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 18; i++)
      store.box(
        i % 2 ? 0x74452a : 0x73432a,
        [15, 1.251 + 0.226 * i, -19.94 + s * 2.989],
        [12.046, 0.204, 0.137],
        sillWood,
      );
    for (let i = 0; i < 5; i++)
      store.box(beam, [9.1 + i * 2.95, 3.25, -19.94 + s * 3.085], [0.137, 4.162, 0.121], upright);
    const front = -19.94 + s * 3;
    for (let i = 0; i < 18; i++)
      store.box(
        i % 2 ? 0x73432a : 0x74452a,
        [15 + s * 6.015, 1.25 + i * 0.226, -19.94],
        [0.087, 0.209, 6.043],
        sillWood,
      );
    for (const f of [-1, 1]) {
      store.stamp([15 + s * 6.066, 3.319, -19.94 + f * 1.393], (s * PI) / 2, [1, 1, 1], () =>
        millWindow(store),
      );
      store.stamp([15 + f * 4.426, 3.299, front + s * 0.055], s > 0 ? 0 : PI, [1, 1, 1], () =>
        millWindow(store),
      );
      store.box(beam, [15 + s * 6.093, 3.213, -19.94 + f * 2.965], [0.147, 4.098, 0.177], upright);
    }
    store.box(wood, [15 + s * 6.085, 3.217, -19.94], [0.129, 4.097, 0.162], upright);
    store.box(wood, [15 + s * 6.098, 4.888, -19.94], [0.149, 0.179, 6.041], sillWood);
    store.box(beam, [15, 2.911, front + s * 0.137], [3.58, 3.421, 0.228], upright);
    const at = (u: number, y: number, d: number): [number, number, number] => [15 + u, y, front + s * d];
    for (let i = 0; i < 16; i++)
      store.box(
        i % 3 ? wood : 0x493120,
        at((i - 7.5) * 0.216, 2.859, 0.263),
        [0.209, 3.249, 0.063],
        upright,
      );
    for (const f of [-1, 1]) {
      const x = f * 0.87;
      store.box(oak, at(x, 2.895, 0.316), [0.113, 3.53, 0.1], upright, [0, 0, -f * 0.477]);
      for (const q of [-1, 1]) {
        store.box(oak, at(x + q * 0.785, 2.861, 0.318), [0.118, 3.258, 0.1], upright);
        store.box(oak, at(x, 2.861 + q * 1.539, 0.325), [1.69, 0.142, 0.118], sillWood);
        store.box(iron, at(x + f * 0.542, 2.861 + q * 1.207, 0.391), [0.731, 0.09, 0.062], blackIron);
        for (const pin of [0.294, 0.613])
          store.cyl(0x95836a, at(x + f * pin, 2.861 + q * 1.207, 0.427), 0.028, 0.028, 'z', metal, 6);
      }
      store.box(iron, at(f * 0.176, 2.593, 0.359), [0.135, 0.391, 0.083], blackIron);
      store.cyl(0xcc9752, at(f * 0.176, 2.594, 0.419), 0.028, 0.187, 'y', metal, 8);
    }
    store.box(iron, at(0, 4.511, 0.337), [5.466, 0.078, 0.109], blackIron);
    store.box(beam, at(0, 4.307, 0.538), [3.974, 0.568, 0.208], sillWood);
    store.plane(
      0xffffff,
      at(0, 4.307, 0.659),
      3.816,
      0.477,
      lettering('SÄGEWERK', '#e2c482', '#33231a'),
      [0, s < 0 ? PI : 0, 0],
    );
  }
  const top = new Batch();
  roof(top, 12, 6, 5.31, 0x6d6456);
  const mill = new T.Group();
  mill.name = 'Timber mill';
  mill.position.set(15, 1.186, -19.94);
  top.build(mill, 'Mill roof').position.y = -1.186;
  mill.userData.vents = pots(12, 6, 5.31 - 1.186);
  const timber = store.build(mill, 'Timber mill');
  timber.position.set(-15, -1.186, 19.94);
  scene.add(mill);
  sites.push(site(mill, 'mill-1', 'mill'));
  return sites;
}
