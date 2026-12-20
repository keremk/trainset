import { site } from './sites.ts';
import * as T from 'three';
import {
  Batch,
  PI,
  TAU,
  blackIron,
  lettering,
  matte,
  metal,
  random,
  satin,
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
const pane = new T.MeshStandardMaterial({
  color: 0x334745,
  roughness: 0.181,
  metalness: 0.39,
  emissive: 0xff9f40,
  emissiveIntensity: 0.065,
  emissiveMap: texture(128, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 100, 80);
    g.addColorStop(0, '#ffe9b0');
    g.addColorStop(1, '#755c40');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#604126';
    c.fillRect(0, 99, 128, 29);
    c.fillRect(11, 60, 8, 50);
    c.fillRect(79, 78, 26, 38);
  }),
});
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
export function interior(dusk: boolean) {
  pane.emissiveIntensity = dusk ? 2.16 : 0.052;
}

function tiles() {
  const rn = random(900);
  const map = texture(768, 512, (c) => {
    c.fillStyle = '#504438';
    c.fillRect(0, 0, 768, 512);
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 16; j++) {
        const x = i * 24,
          y = j * 32;
        const grad = c.createLinearGradient(x, y, x + 24, y);
        const tone = 67 + rn() * 20;
        grad.addColorStop(0, 'hsl(35 8% ' + (tone - 12) + '%)');
        grad.addColorStop(0.21, 'hsl(35 8% ' + (tone + 9) + '%)');
        grad.addColorStop(0.47, 'hsl(35 8% ' + tone + '%)');
        grad.addColorStop(0.9, 'hsl(35 8% ' + (tone - 13) + '%)');
        grad.addColorStop(1, 'hsl(35 8% ' + (tone - 29) + '%)');
        c.fillStyle = grad;
        c.fillRect(x, y, 24, 30);
        c.fillStyle = 'rgba(28,20,19,.25)';
        c.fillRect(x, y, 24, 4);
        c.fillStyle = 'rgba(255,235,197,.45)';
        c.fillRect(x, y + 28, 24, 2);
      }
  });
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.23,
    roughness: 0.8,
    vertexColors: true,
  });
}
const roofTiles = tiles();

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
  b.box(beam, [x, y, z], [1.381, 1.874, 0.17]);
  b.box(ivory, [x, y, z + sign * 0.095], [1.203, 1.674, 0.115]);
  b.box(0xffffff, [x, y, z + sign * 0.148], [1.075, 1.536, 0.062], pane);
  b.box(cream, [x, y, z + sign * 0.19], [0.05, 1.59, 0.065]);
  for (const a of [-1, 1]) {
    b.box(cream, [x, y + a * 0.293, z + sign * 0.184], [1.081, 0.047, 0.067]);
    b.box(shutter, [x + a * 0.923, y, z + sign * 0.095], [0.442, 1.783, 0.109], satin);
    for (const f of [-1, 1])
      b.box(beam, [x + a * 0.924, y + f * 0.619, z + sign * 0.154], [0.42, 0.061, 0.037]);
    for (let i = 0; i < 7; i++)
      b.box(0x111515, [x + a * 0.918, y - 0.4 + 0.135 * i, z + sign * 0.158], [0.39, 0.033, 0.031]);
  }
  b.box(0xbda991, [x, y - 0.998, z + sign * 0.093], [1.578, 0.149, 0.395]);
  if (flowers) {
    b.box(wood, [x, y - 0.838, z + sign * 0.353], [1.439, 0.272, 0.278]);
    for (let i = 0; i < 21; i++) {
      const a = x + rnd() * 1.402 - 0.701,
        h = y - 0.74 + rnd() * 0.242;
      b.stone(
        rnd() < 0.5 ? 0x467226 : 0x32451a,
        [a, h, z + sign * (0.54 + rnd() * 0.106)],
        [0.152, 0.142, 0.133],
      );
      b.stone(rnd() < 0.8 ? 0xcd241d : 0xf28b8d, [a, h + 0.068, z + sign * 0.73], [0.077, 0.086, 0.084]);
    }
  }
}

function door(b: Batch, x: number, z: number, s: number) {
  b.box(beam, [x, 1.32, z], [1.632, 2.695, 0.18]);
  b.box(wood, [x, 1.232, z + s * 0.115], [1.402, 2.465, 0.112], satin);
  b.box(0xffffff, [x, 1.718, z + s * 0.181], [1.164, 1.219, 0.071], pane);
  for (const f of [-1, 1]) {
    b.box(oak, [x + 0.278 * f, 1.718, z + s * 0.219], [0.042, 1.247, 0.037]);
    b.box(oak, [x, 1.718 + 0.226 * f, z + s * 0.219], [1.19, 0.052, 0.059]);
    b.box(beam, [x + 0.294 * f, 0.563, z + s * 0.19], [0.508, 0.721, 0.067]);
  }
  b.ball(0xd19a4d, [x + 0.561, 1.034, z + s * 0.266], [0.061, 0.063, 0.071], metal);
  b.box(0x92755a, [x, 0.077, z + s * 0.407], [1.873, 0.154, 0.803]);
}

export function roof(b: Batch, w: number, d: number, h: number, paint: number, chimney = true) {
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
  b.add(g, cream, [-w / 2, h, 0], [1, 1, 1], matte, [0, PI / 2, 0]);
  for (const s of [-1, 1]) {
    const center = crest - half * Math.tan(pitch) * 0.5;
    b.box(wood, [0, center, (s * half) / 2], [w + 1.311, 0.242, span], matte, [s * pitch, 0, 0]);
    const face = new T.PlaneGeometry(w + 1.37, span + 0.11);
    const uv = face.getAttribute('uv');
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * (w + 1.37)) / 8, (uv.getY(i) * span) / 5);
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
  for (let i = 0; i < w + 1.3; i += 0.414)
    b.cyl(paint, [i - w / 2 - 0.482, crest + 0.124, 0], 0.173, 0.396, 'x', matte, 10);
  if (!chimney) return;
  b.box(0xa04d2c, [w * 0.294, crest - 0.149, -0.807], [0.84, 2.7, 0.776]);
  for (let j = 0; j < 8; j++)
    b.box(0xc49276, [w * 0.294, crest - 0.412 + j * 0.213, -0.807], [0.865, 0.031, 0.789]);
  b.box(0x673c2a, [w * 0.294, crest + 1.235, -0.807], [1.099, 0.19, 0.972]);
  for (const f of [-1, 1]) b.cyl(0x653a2d, [w * 0.294 + f * 0.215, crest + 1.476, -0.807], 0.143, 0.316);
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
    b.plane(
      0xffffff,
      [0, 3.346, s * (z + 0.244)],
      4.571,
      0.746,
      lettering('FALKENRIED', '#fff8de', '#193932'),
      [0, s < 0 ? PI : 0, 0],
    );
    b.plane(
      0xffffff,
      [s * (w / 2 + 0.168), 3.29, 0],
      4.63,
      0.762,
      lettering('FALKENRIED', '#fffbde', '#193932'),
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
  b.box(wall, [0, h / 2, 0], [w, h, d], plaster);
  b.box(0xb69b77, [0, -0.389, 0], [w + 0.325, 1.53, d + 0.275], brick);
  for (const s of [-1, 1]) {
    b.box(beam, [0, h - 0.242, (s * d) / 2], [w + 0.08, 0.24, 0.218]);
    for (const f of [-1, 1]) b.box(wood, [f * (w / 2 - 0.057), h / 2, (s * d) / 2], [0.193, h, 0.209]);
    door(b, 0, (s * d) / 2, s);
    for (const f of [-1, 1]) {
      windowBox(b, f * w * 0.338, 1.72, (s * d) / 2, s, shutter, rng, false);
      if (storeys === 2) windowBox(b, f * w * 0.338, 5.51, (s * d) / 2, s, shutter, rng, s > 0);
    }
    if (storeys === 2) {
      windowBox(b, 0, 5.51, (s * d) / 2, s, shutter, rng, s > 0);
      b.box(beam, [0, 4.217, (s * d) / 2], [w + 0.174, 0.21, 0.237]);
      for (const f of [-1, 1]) b.box(wood, [f * w * 0.17, 5.6, (s * d) / 2], [0.137, 2.68, 0.243]);
    }
  }
  roof(b, w, d, h, tile);
  if (isStation) stationDetails(b, w, d);
  return b;
}

export function buildings(scene: T.Scene) {
  const depot = build(12.55, 7.04, 2, 0xffedc9, 0xb74922, bottle, true).build(
    scene,
    'Falkenried station',
  );
  depot.position.set(6, 1.018, 20.78);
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
      );
    for (let i = 0; i < 5; i++)
      store.box(beam, [9.1 + i * 2.95, 3.25, -19.94 + s * 3.085], [0.137, 4.162, 0.121]);
    store.box(wood, [15, 2.911, -19.94 + s * 3.137], [3.58, 3.421, 0.228]);
    for (const f of [-1, 1])
      store.box(0xb78961, [15 + f * 0.879, 2.906, -19.94 + s * 3.28], [0.121, 3.721, 0.093], matte, [
        0,
        0,
        f * 0.43,
      ]);
    store.plane(
      0xffffff,
      [15, 4.969, -19.94 + s * 3.216],
      3.814,
      0.531,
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
  const timber = store.build(mill, 'Timber mill');
  timber.position.set(-15, -1.186, 19.94);
  scene.add(mill);
  sites.push(site(mill, 'mill-1', 'mill'));
  return sites;
}
