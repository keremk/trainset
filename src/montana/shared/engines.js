// American steam of the turn of the century. Vehicles drive towards +x with the rail at y = 0.
import { cowboy } from './people.js';
const TAU = Math.PI * 2;
const round = (x, y, r, n = 26) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [x, y + Math.sin(a) * r, Math.cos(a) * r]; });
const turned = (kit, b, color, at, profile, finish, n = 22) =>
  b.add(kit.loft(profile.map(([r, y]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; })), 0xffffff), color, at, [1, 1, 1], finish);

export function coupler(b, kit, x, s, y = 0.86) {
  const f = kit.finish.casting;
  b.box(0x33312f, [x - s * 0.2, y, 0], [0.5, 0.2, 0.2], f);
  b.round(0x33312f, [x + s * 0.08, y, 0.04], [0.22, 0.3, 0.28], 0.05, f);
}

function wheelset(kit, axle, { color, tire, spokes, name, crank = 0, phases = [0, 0], weight = false }) {
  const w = kit.moving(axle, name), { matte, satin, steel } = kit.finish, R = axle.radius;
  w.cyl(0x3a3937, [0, 0, 0], 0.075, 1.5, 'z', steel, 10);
  for (const [k, z] of [-0.77, 0.77].entries()) {
    const s = z > 0 ? 1 : -1;
    w.ring(tire, [0, 0, z], R - 0.035, 0.07, 'z', steel);
    w.ring(0x4a4a49, [0, 0, z - s * 0.06], R + 0.012, 0.035, 'z', steel);
    w.ring(color, [0, 0, z], R - 0.1, 0.07, 'z', satin);
    w.cyl(color, [0, 0, z], R * 0.2, 0.16, 'z', satin, 14);
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * TAU;
      w.rod(color, [0, 0, z], [Math.cos(a) * (R - 0.1), Math.sin(a) * (R - 0.1), z], 0.026, satin, 5);
    }
    if (crank) {
      const p = phases[k], cx = Math.cos(p) * crank, cy = Math.sin(p) * crank;
      w.cyl(color, [cx * 0.55, cy * 0.55, z], R * 0.24, 0.13, 'z', satin, 12);
      w.cyl(0xb9b6ac, [cx, cy, z + s * 0.14], 0.055, 0.2, 'z', kit.finish.chrome, 10);
      if (weight) for (const t of [-0.32, 0, 0.32]) w.box(color, [-Math.cos(p + t) * R * 0.66, -Math.sin(p + t) * R * 0.66, z], [R * 0.3, R * 0.3, 0.1], satin, [0, 0, p + t]);
    }
  }
  return w;
}

export function tenWheeler(kit, o = {}) {
  const b = kit.batch('Engine'), { paint, satin, matte, chrome, steel, blackIron, casting } = kit.finish;
  const { jacket = 0x46525b, black = 0x24272a, cab = 0x5e2a20, wheels = 0x742a22, line = 0xd2ab55, number = '328', stack = 'diamond', name = 'MONTANA CENTRAL' } = o;
  const brass = 0xcaa04a, cy = 2.28, ax = [-2.55, -0.85, 0.85], R = 0.79, crank = 0.3, slide = 3.4;

  // Wheels and rods
  ax.forEach((x, i) => wheelset(kit, { x, y: R, radius: R }, { color: wheels, tire: 0xc9c4b6, spokes: 14, name: `Driver ${i}`, crank, phases: [Math.PI / 2, 0], weight: true }));
  for (const [i, x] of [2.75, 4.3].entries()) wheelset(kit, { x, y: 0.38, radius: 0.38 }, { color: wheels, tire: 0xc9c4b6, spokes: 10, name: `Leading ${i}` });
  for (const s of [-1, 1]) {
    const phase = s < 0 ? Math.PI / 2 : 0, axle = { x: ax[1], y: R, radius: R, crank, phase }, z = s * 0.97;
    const side = kit.moving({ ...axle, does: 'circle' }, `Coupling rod ${s}`);
    side.box(0xc4c1b6, [0, 0, z], [3.5, 0.13, 0.055], chrome);
    for (const u of [-1.7, 0, 1.7]) { side.cyl(0xc4c1b6, [u, 0, z], 0.115, 0.075, 'z', chrome, 12); side.cyl(brass, [u, 0, z + s * 0.045], 0.05, 0.03, 'z', chrome, 8); }
    const main = kit.moving({ ...axle, does: 'link', length: slide }, `Main rod ${s}`);
    main.box(0xd0cdc2, [slide / 2, 0, z + s * 0.09], [slide - 0.1, 0.12, 0.05], chrome);
    for (const u of [0, slide]) main.cyl(0xd0cdc2, [u, 0, z + s * 0.09], 0.12, 0.08, 'z', chrome, 12);
    const head = kit.moving({ ...axle, does: 'slide', length: slide }, `Crosshead ${s}`);
    head.box(0x8d8a82, [ax[1] + slide, R, z + s * 0.06], [0.36, 0.34, 0.14], steel);
    head.rod(0xd8d5ca, [ax[1] + slide, R, z + s * 0.06], [ax[1] + slide + 0.95, R, z + s * 0.06], 0.035, chrome, 8);
    // Cylinder, steam chest and guide bars
    const q = s * 1.1;
    b.cyl(black, [3.75, R, q], 0.33, 0.92, 'x', satin, 20);
    for (const u of [-0.48, 0.48]) b.cyl(brass, [3.75 + u, R, q], 0.31, 0.05, 'x', chrome, 20);
    b.round(black, [3.75, R + 0.48, q * 0.96], [0.86, 0.36, 0.46], 0.05, satin);
    b.box(brass, [3.75, R + 0.67, q * 0.96], [0.9, 0.03, 0.5], chrome);
    for (const u of [-0.2, 0.2]) b.box(0x9a978d, [2.7, R + u, z + s * 0.06], [1.5, 0.045, 0.09], steel);
    b.pipe(black, [[3.9, R + 0.65, q * 0.9], [4.0, 1.75, s * 0.85], [4.05, 2.1, s * 0.6]], 0.11, satin);
    // Running board with a painted edge and steps
    b.box(0x5d4431, [0.95, 1.73, s * 1.06], [6.7, 0.05, 0.56], matte);
    b.box(line, [0.95, 1.7, s * 1.345], [6.7, 0.09, 0.02], satin);
    for (const x of [-1.9, 0, 1.9, 3.6]) b.rod(black, [x, 1.7, s * 1.15], [x, 1.85, s * 0.68], 0.025, satin, 5);
    // Handrail on brass stanchions
    b.rod(0xd8d2c0, [-1.9, cy + 0.42, s * 0.86], [4.7, cy + 0.42, s * 0.79], 0.02, chrome, 6);
    for (const x of [-1.2, 0.4, 2, 3.6]) b.rod(brass, [x, cy + 0.42, s * 0.66], [x, cy + 0.42, s * 0.85], 0.025, chrome, 6);
    // Air tank, springs, frame
    b.cyl(black, [-0.85, 1.52, s * 1.12], 0.17, 1.5, 'x', satin, 12);
    b.box(black, [0.35, 1.02, s * 0.5], [8.9, 0.24, 0.12], casting);
    for (const x of ax) b.pipe(0x3f3d3a, [[x - 0.6, 1.5, s * 0.5], [x, 1.68, s * 0.5], [x + 0.6, 1.5, s * 0.5]], 0.045, casting);
  }
  // Boiler: smokebox, barrel with brass bands, wagon top and firebox
  b.add(kit.loft([round(4.92, cy, 0.71), round(3.55, cy, 0.71)], 0xffffff), 0x33353a, [0, 0, 0], [1, 1, 1], satin);
  b.add(kit.loft([round(3.56, cy, 0.695), round(1.0, cy, 0.71), round(0.0, cy + 0.07, 0.8), round(-2.1, cy + 0.08, 0.81)], 0xffffff), jacket, [0, 0, 0], [1, 1, 1], paint);
  for (const [x, r, y] of [[3.5, 0.715, cy], [2.55, 0.717, cy], [1.6, 0.722, cy], [0.75, 0.745, cy + 0.015], [-0.4, 0.82, cy + 0.075], [-1.4, 0.826, cy + 0.08]]) b.cyl(brass, [x, y, 0], r, 0.05, 'x', chrome, 28);
  b.box(black, [-1.45, 1.4, 0], [1.9, 1.3, 1.15], satin);
  // Smokebox front with the number
  b.cyl(0x2b2d31, [4.95, cy, 0], 0.72, 0.08, 'x', satin, 28);
  b.cyl(0x3b3e42, [5.01, cy, 0], 0.5, 0.06, 'x', satin, 24);
  b.cyl(brass, [5.05, cy, 0], 0.21, 0.04, 'x', chrome, 20);
  kit.sign(b, number, [5.08, cy, 0], [0.32, 0.17], { ink: '#1b1a18', back: 'none', turn: Math.PI / 2 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.stone(0x8a8780, [5.0, cy + Math.sin(a) * 0.62, Math.cos(a) * 0.62], [0.03, 0.03, 0.03], steel); }
  // Oil headlamp on its bracket
  b.box(black, [4.72, cy + 0.84, 0], [0.62, 0.07, 0.5], satin);
  b.round(cab, [4.74, cy + 1.18, 0], [0.52, 0.6, 0.52], 0.04, paint);
  b.cyl(brass, [5.03, cy + 1.18, 0], 0.27, 0.12, 'x', chrome, 22);
  b.cyl(0xfff1c8, [5.1, cy + 1.18, 0], 0.22, 0.03, 'x', kit.finish.warm, 20);
  b.cyl(black, [4.74, cy + 1.56, 0], 0.13, 0.2, 'y', satin, 12, 0.09);
  // Stack
  if (stack === 'diamond') turned(kit, b, black, [4.1, 0, 0], [[0.33, 2.88], [0.24, 3.02], [0.22, 3.42], [0.27, 3.46], [0.6, 3.98], [0.6, 4.05], [0.34, 4.4], [0.36, 4.46], [0.26, 4.46]], satin, 24);
  else turned(kit, b, black, [4.1, 0, 0], [[0.36, 2.88], [0.25, 3.05], [0.23, 3.5], [0.27, 4.1], [0.34, 4.14], [0.34, 4.24], [0.24, 4.26]], satin, 24);
  b.cyl(brass, [4.1, 3.02, 0], 0.27, 0.06, 'y', chrome, 20);
  // Sand dome, bell and steam dome
  const dome = (x, y, r, h, c) => {
    turned(kit, b, c, [x, y, 0], [[r + 0.12, 0], [r, 0.12], [r * 0.96, h * 0.72], [r * 0.7, h * 0.93], [0.02, h]], paint, 22);
    for (const v of [0.16, h * 0.68]) b.cyl(brass, [x, y + v, 0], r + 0.02, 0.05, 'y', chrome, 22);
  };
  dome(2.75, cy + 0.62, 0.33, 0.86, jacket);
  dome(0.35, cy + 0.74, 0.4, 0.98, jacket);
  for (const s of [-1, 1]) {
    b.box(brass, [1.6, cy + 0.92, s * 0.26], [0.07, 0.55, 0.05], chrome);
    b.pipe(0x55585a, [[2.75, cy + 0.8, s * 0.33], [2.3, cy + 0.3, s * 0.76], [1.75, 1.75, s * 0.75], [1.7, 0.6, s * 0.72]], 0.025, steel);
  }
  turned(kit, b, brass, [1.6, cy + 0.72, 0], [[0.24, 0], [0.21, 0.05], [0.16, 0.2], [0.13, 0.36], [0.02, 0.42]], chrome, 18);
  b.box(brass, [1.6, cy + 1.2, 0], [0.09, 0.07, 0.6], chrome);
  b.cyl(brass, [-0.25, cy + 1.05, 0.25], 0.06, 0.4, 'y', chrome, 10);
  b.cyl(brass, [-0.55, cy + 1.05, 0], 0.08, 0.36, 'y', chrome, 10);

  // Cab: open at the back, with a floor, side sheets and windows
  const back = -4.25, front = -2.1, mid = (back + front) / 2, long = front - back, wide = 1.36;
  b.box(black, [mid - 0.1, 1.42, 0], [long + 0.3, 0.12, 2.6], satin);
  for (const s of [-1, 1]) {
    b.box(cab, [mid, 2.02, s * wide], [long, 1.1, 0.07], paint);
    b.box(cab, [mid, 3.42, s * wide], [long, 0.34, 0.07], paint);
    for (const x of [back + 0.08, mid, front - 0.08]) b.box(cab, [x, 2.95, s * wide], [0.16, 0.8, 0.07], paint);
    for (const x of [(back + mid) / 2, (front + mid) / 2]) {
      b.box(line, [x, 2.59, s * (wide + 0.04)], [0.86, 0.035, 0.02], satin);
      b.box(line, [x, 3.25, s * (wide + 0.04)], [0.86, 0.035, 0.02], satin);
    }
    b.box(0x3a2418, [mid + 0.2, 2.56, s * (wide + 0.08)], [1.3, 0.07, 0.2], satin);
    b.box(line, [mid, 1.56, s * (wide + 0.04)], [long - 0.2, 0.03, 0.02], satin);
    b.box(line, [mid, 2.42, s * (wide + 0.04)], [long - 0.2, 0.03, 0.02], satin);
    kit.sign(b, number, [mid, 2.0, s * (wide + 0.045)], [0.95, 0.5], { ink: '#e3be68', back: 'none', turn: s > 0 ? 0 : Math.PI });
    kit.sign(b, name, [0.9 - 1.75, 0, 0], [0.01, 0.01], { back: 'none' });
    b.box(cab, [front - 0.03, 2.6, s * 1.08], [0.07, 2.1, 0.56], paint);
    b.box(0xffffff, [front + 0.01, 2.92, s * 1.08], [0.02, 0.62, 0.38], kit.finish.tinted);
    b.rod(0xd8d2c0, [back - 0.03, 1.5, s * (wide + 0.04)], [back - 0.03, 2.7, s * (wide + 0.04)], 0.02, chrome, 5);
    for (const y of [0.55, 0.95]) b.box(black, [back + 0.25, y, s * 1.25], [0.4, 0.04, 0.3], satin);
    b.rod(black, [back + 0.08, 0.5, s * 1.36], [back + 0.08, 1.4, s * 1.36], 0.02, satin, 4);
  }
  const arc = (x) => Array.from({ length: 13 }, (_, i) => { const t = i / 12 - 0.5; return [x, 3.62 + 0.34 * (1 - (2 * t) ** 2), t * 3.16]; });
  const under = (x) => arc(x).map(([u, y, z]) => [u, y - 0.07, z]).reverse();
  b.add(kit.loft([[...arc(back - 0.45), ...under(back - 0.45)], [...arc(front + 0.3), ...under(front + 0.3)]], 0xffffff), 0x2d2a28, [0, 0, 0], [1, 1, 1], satin);
  b.box(0x2d2a28, [mid, 4.0, 0], [0.7, 0.1, 0.7], satin);
  for (const x of [back + 0.04, front - 0.03]) for (let i = 0; i < 9; i++) { const z = (i / 8 - 0.5) * 2.6; b.box(cab, [x, 3.66 + 0.13 * (1 - (z / 1.4) ** 2), z], [0.06, 0.26 * (1 - (z / 1.6) ** 2) + 0.06, 0.34], paint); }
  // Backhead, gauges and crew
  b.cyl(black, [front - 0.15, cy + 0.08, 0], 0.8, 0.12, 'x', satin, 24);
  b.cyl(0xffffff, [front - 0.23, cy - 0.35, 0], 0.17, 0.04, 'x', kit.glow(0xff7a2a, 3, 1), 14);
  for (const z of [-0.28, 0, 0.28]) b.cyl(brass, [front - 0.24, cy + 0.45, z], 0.09, 0.05, 'x', chrome, 12);
  b.rod(0xb03a2a, [front - 0.3, cy + 0.2, 0.1], [front - 0.55, cy + 0.25, -0.35], 0.022, satin, 5);
  b.stamp([mid + 0.15, 2.02, -0.98], [0, Math.PI / 2, 0], 1, () => cowboy(kit, b, { legs: 'sit', hat: 0, cap: 0x3f5068, shirt: 0x54708a, vest: 0, coat: 0x43566c, trousers: 0x43566c, bandana: 0xa8322c, gun: false, moustache: 0x4a3322, left: 'rest', right: 'rest' }));
  b.box(0x3a2418, [mid + 0.15, 1.75, -0.98], [0.5, 0.5, 0.5], matte);
  b.stamp([back + 0.35, 1.48, 0.7], [0, 1.2, 0], 0.98, () => cowboy(kit, b, { hat: 0, cap: 0x35332f, shirt: 0x8c8474, vest: 0, trousers: 0x43566c, bandana: 0x2f4c78, gun: false, left: 'hold', right: 'hold' }));

  // Pilot beam and cowcatcher
  b.box(cab, [5.28, 1.02, 0], [0.2, 0.36, 2.62], paint);
  b.box(line, [5.39, 1.02, 0], [0.015, 0.05, 2.4], satin);
  b.box(black, [4.9, 1.0, 0], [0.6, 0.2, 1.0], casting);
  for (let i = -7; i <= 7; i++) {
    const z = i * 0.165, tip = 6.42 - Math.abs(z) * 0.72;
    b.rod(wheels, [5.32, 0.86, z * 0.9], [tip, 0.2, z * 1.08], 0.032, satin, 5);
  }
  for (const s of [-1, 1]) {
    b.rod(black, [6.44, 0.19, 0], [5.55, 0.19, s * 1.3], 0.045, satin, 6);
    b.rod(black, [5.35, 0.9, s * 1.05], [5.55, 0.19, s * 1.28], 0.04, satin, 6);
    b.rod(brass, [5.3, 1.2, s * 1.0], [5.3, 1.62, s * 1.0], 0.02, chrome, 5);
    b.box(s > 0 ? 0xe9e2cf : 0xb03a2a, [5.24, 1.5, s * 1.0], [0.26, 0.22, 0.02], matte);
    b.rod(black, [4.95, cy - 0.45, s * 0.42], [5.25, 1.15, s * 0.72], 0.035, satin, 6);
  }
  b.rod(0xd8d2c0, [5.42, 1.32, -0.95], [5.42, 1.32, 0.95], 0.018, chrome, 5);
  coupler(b, kit, 5.5, 1, 0.8);
  b.box(black, [back - 0.15, 1.0, 0], [0.5, 0.2, 1.8], casting);
}

export function tender(kit, o = {}) {
  const b = kit.batch('Tender'), { paint, satin, matte, chrome, casting } = kit.finish;
  const { color = 0x24272a, line = 0xd2ab55, name = 'MONTANA CENTRAL', coal = true, deck = 0x5e2a20 } = o;
  const L = 6.6, h = L / 2;
  b.box(0x3a2a20, [0, 1.02, 0], [L + 0.3, 0.26, 2.5], matte);
  b.box(line, [0, 1.13, 1.255], [L + 0.3, 0.03, 0.015], satin);
  b.box(line, [0, 1.13, -1.255], [L + 0.3, 0.03, 0.015], satin);
  b.round(color, [-0.1, 1.86, 0], [L - 0.5, 1.45, 2.42], 0.16, paint);
  for (const s of [-1, 1]) {
    b.box(color, [-0.1, 2.7, s * 1.24], [L - 0.7, 0.34, 0.05], paint, [s * 0.32, 0, 0]);
    b.box(line, [-0.1, 2.5, s * 1.225], [L - 0.9, 0.035, 0.015], satin);
    b.box(line, [-0.1, 1.24, s * 1.225], [L - 0.9, 0.035, 0.015], satin);
    kit.sign(b, name, [-0.15, 1.86, s * 1.222], [4.7, 0.42], { ink: '#e3be68', back: 'none', turn: s > 0 ? 0 : Math.PI });
    for (const x of [-h + 0.05, h - 0.12]) {
      b.rod(0xd8d2c0, [x, 1.2, s * 1.28], [x, 2.35, s * 1.28], 0.02, chrome, 5);
      b.box(color, [x, 0.55, s * 1.22], [0.4, 0.04, 0.26], satin);
      b.rod(color, [x, 0.55, s * 1.3], [x, 1.0, s * 1.3], 0.02, satin, 4);
    }
  }
  b.box(color, [-h + 0.15, 2.7, 0], [0.05, 0.34, 2.4], paint, [0, 0, 0.3]);
  // Coal at the front, the water hatch at the back
  const r = kit.random(7);
  if (coal) {
    b.box(0x17171a, [0.85, 2.6, 0], [3.6, 0.3, 2.0], matte);
    for (let i = 0; i < 150; i++) {
      const u = r(), v = r() - 0.5, x = -0.9 + u * 3.7, z = v * 2.0;
      b.stone(r() > 0.5 ? 0x17171a : 0x232327, [x, 2.68 + 0.5 * (1 - (2 * v) ** 2) * (0.5 + 0.5 * u) + r() * 0.08, z], [0.1 + r() * 0.13, 0.09 + r() * 0.08, 0.1 + r() * 0.12], satin, [r() * 3, r() * 3, 0]);
    }
  }
  b.cyl(color, [-2.0, 2.68, 0], 0.4, 0.22, 'y', satin, 18);
  b.box(deck, [-1.35, 2.72, 0], [0.8, 0.24, 1.6], matte);
  b.round(deck, [-h + 0.35, 2.95, 0], [0.4, 0.42, 0.4], 0.04, paint);
  b.cyl(0xffe9b0, [-h + 0.13, 2.95, 0], 0.15, 0.04, 'x', kit.finish.warm, 14);
  coupler(b, kit, -h - 0.35, -1);
  b.box(0x33312f, [h + 0.2, 1.0, 0], [0.4, 0.16, 0.5], casting);
}
