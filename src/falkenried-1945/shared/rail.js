import { PI, ONE, O } from './shapes.js';

export const iron = 0x282b2b, soot = 0x171918, buff = 0xa39d8b, brass = 0xb69052;

// Print the plates, including repeats on both sides, in one texture.
const sheets = new WeakMap();
export function transfers(kit, b, rows) {
  let pen;
  const map = kit.texture(448, 80 * rows, (c) => {
    pen = c;
    c.scale(448 / 512, 80 / 128);
    c.fillStyle = '#f2e7ca';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = 'bold 94px Arial,sans-serif';
  });
  const material = kit.material({ map, roughness: 0.65, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const sheet = { pen, material, rows, labels: new Map() };
  sheets.set(b, sheet);
  return sheet;
}
function transfer(kit, b, text, w, h) {
  let sheet = sheets.get(b);
  if (!sheet || (!sheet.labels.has(text) && sheet.labels.size === sheet.rows)) sheet = transfers(kit, b, 1);
  const { labels, pen, material, rows } = sheet;
  if (!labels.has(text)) {
    pen.fillText(text, 256, 128 * labels.size + 69, 470);
    labels.set(text, labels.size);
  }
  const face = new kit.T.PlaneGeometry(w, h), uv = face.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (labels.get(text) + 1 - uv.getY(i)) / rows);
  b.add(face, 0xffffff, [0, 0, 0.032], ONE, material);
}

export function plate(kit, b, text, at, w, h, turn, rim = 0xa79c7f) {
  b.stamp(at, turn, () => {
    b.box(rim, O, [w + 0.044, h + 0.034, 0.032], kit.finish.chrome);
    b.box(soot, [0, 0, 0.018], [w, h, 0.022], kit.finish.casting);
    transfer(kit, b, text, w, h * 1.1);
  });
}

export function line(kit, b, color, points, r, m, n = 6) {
  const curve = new kit.T.CatmullRomCurve3(points.map((p) => new kit.T.Vector3(...p)));
  b.add(new kit.T.TubeGeometry(curve, points.length * 2, r, n), color, O, ONE, m);
}

// The outer face is just inside the coupling plane. Keep the beam,
// fasteners, spring casings and hoses on one batch, even on a bogie wagon.
export function endGear(kit, b, length, color, ends = [-1, 1]) {
  const { casting, steel, chrome } = kit.finish;
  for (const end of ends) b.stamp([(length / 2 - 0.556) * end, 1.047, 0], end < 0 ? PI : 0, () => {
    b.box(color, O, [0.184, 0.374, 2.74], casting);
    for (const s of [-1, 1]) {
      b.box(color, [0, s * 0.182, 0], [0.225, 0.034, 2.76], casting);
      const z = s * 0.871;
      b.box(iron, [0.117, 0, z], [0.073, 0.32, 0.37], steel);
      for (const y of [-0.119, 0.119]) for (const q of [-1, 1])
        b.cyl(buff, [0.16, y, z + q * 0.144], 0.027, 0.033, 'x', chrome, 6);
      kit.turned(b, iron, [0, 0, z], [[0.149, 0.142], [0.321, 0.139], [0.326, 0.16], [0.354, 0.16], [0.354, 0.101]], 'x', casting, 14);
      b.cyl(buff, [0.402, 0, z], 0.097, 0.113, 'x', chrome, 12);
      kit.turned(b, 0x4c4941, [0, 0, z], [[0.445, 0.097], [0.461, 0.213], [0.494, 0.223], [0.523, 0.196], [0.529, 0]], 'x', steel, 20);
      for (const u of [0.238, 0.647, 1.203]) b.stone(buff, [0.092, 0.098, s * u], [0.022, 0.024, 0.024], chrome);
      line(kit, b, soot, [[0.071, 0, s * 0.46], [0.302, -0.031, s * 0.48], [0.32, -0.407, s * 0.564],
        [0.231, -0.55, s * 0.435], [0.156, -0.409, s * 0.303]], 0.031, casting, 5);
      b.cyl(brass, [0.19, 0, s * 0.46], 0.054, 0.071, 'x', chrome, 7);
      b.cyl(iron, [0.155, -0.377, s * 0.303], 0.051, 0.138, 'y', steel, 7);
    }
    b.box(soot, [0.135, 0, 0], [0.09, 0.266, 0.339], steel);
    b.cyl(iron, [0.287, 0, 0], 0.081, 0.263, 'x', chrome, 10);
    b.box(iron, [0.413, 0.049, 0], [0.113, 0.17, 0.119], steel);
    for (const z of [-0.065, 0.065]) b.rod(iron, [0.333, -0.03, z], [0.433, -0.358, z], 0.024, steel, 5);
    b.cyl(buff, [0.433, -0.358, 0], 0.051, 0.187, 'z', chrome, 8);
    b.ring(iron, [0.433, -0.473, 0], 0.099, 0.023, 'x', steel, 10);
  });
}

export function steps(kit, b, x, z, color, n, top, w = 0.56) {
  const f = kit.finish;
  for (let i = 0; i < n; i++) {
    const y = top - 0.342 * i;
    b.box(iron, [x, y, z], [w, 0.054, 0.273], f.casting);
    b.box(0x9b865d, [x, y + 0.009, z + 0.139 * Math.sign(z)], [w, 0.035, 0.023], f.chrome);
  }
  for (const s of [-1, 1]) b.box(color, [x + w * s / 2, top + 0.344 - 0.171 * n, z],
    [0.041, 0.342 * n + 0.04, 0.091], f.casting);
}
