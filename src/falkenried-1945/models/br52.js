import { profile, ONE, dull } from '../shared/shapes.js';
export const info = {
  kind: 'locomotive', type: 'steam', name: 'Class 52 war locomotive', about: 'Ten coupled wheels, plain grey, built by the thousand from 1942', color: 0x3b3f3e,
  paints: [{ name: 'Wheels', color: 0x6e2418 }],
  length: 14.2, pivots: 6.6, axles: 2, axleSpan: 6.6, wheel: 0.7, gear: false, cab: [-3.7, 3.35, 1.18, 0], headlight: 6.9, chimney: [5.55, 4.45], sound: 'freight', number: '52 7415',
};
export default function (kit) {
  const b = kit.batch('Class 52'), { steel, matte, warm, tinted } = kit.finish, paint = dull(kit), satin = paint, blackIron = paint;
  const body = 0x3b3f3e, black = 0x1b1b1b, red = 0x6e2418, bright = 0x8a8b89;
  const X = [-3.1, -1.45, 0.2, 1.85, 3.5], R = 0.7, C = 0.33;
  // Frame and beams
  for (const z of [-0.5, 0.5]) b.box(red, [0.1, 1.0, z], [12.6, 0.62, 0.08], satin);
  b.box(red, [6.45, 1.12, 0], [0.16, 0.62, 2.7], satin);
  b.box(red, [-6.5, 1.1, 0], [0.14, 0.5, 2.6], satin);
  for (const z of [-0.87, 0.87]) { b.cyl(black, [6.72, 1.05, z], 0.11, 0.44, 'x', blackIron, 12); b.cyl(bright, [7.02, 1.05, z], 0.24, 0.07, 'x', steel, 18); }
  b.box(black, [6.75, 1.0, 0], [0.4, 0.14, 0.12], blackIron);
  // Boiler with bands
  b.cyl(body, [0.6, 3.02, 0], 0.9, 8.4, 'x', paint, 36);
  b.cyl(black, [5.55, 3.02, 0], 0.93, 1.9, 'x', satin, 36);
  b.cyl(black, [6.54, 3.02, 0], 0.86, 0.1, 'x', satin, 32, 0.78);
  b.cyl(black, [6.6, 3.02, 0], 0.76, 0.06, 'x', satin, 32);
  b.cyl(bright, [6.68, 3.02, 0], 0.07, 0.14, 'x', steel, 12);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; b.box(black, [6.6, 3.02 + Math.cos(a) * 0.78, Math.sin(a) * 0.78], [0.1, 0.14, 0.09], satin, [a, 0, 0]); }
  for (const x of [-3, -1.6, -0.2, 1.2, 2.6, 4.0]) b.ring(0x2b2e2d, [x, 3.02, 0], 0.905, 0.022, 'x', satin);
  // Firebox
  b.add(profile(kit, [[-4.4, 1.35], [-4.4, 3.02], [-1.7, 3.02], [-1.7, 1.7]], 1.8), body, [0, 0, 0], ONE, paint);
  // Smokebox saddle
  b.box(black, [5.2, 1.75, 0], [1.5, 0.9, 1.1], satin);
  // Chimney, domes, bell, pipes
  b.cyl(black, [5.55, 4.05, 0], 0.32, 0.5, 'y', satin, 22, 0.28);
  b.cyl(black, [5.55, 4.32, 0], 0.32, 0.1, 'y', satin, 22, 0.37);
  b.round(body, [2.5, 3.98, 0], [1.9, 0.5, 0.95], 0.16, paint);
  b.cyl(body, [-0.6, 4.0, 0], 0.42, 0.5, 'y', paint, 20, 0.38);
  b.ball(body, [-0.6, 4.24, 0], [0.38, 0.14, 0.38], paint);
  for (const s of [-1, 1]) {
    b.rod(body, [2.0, 3.9, s * 0.45], [1.7, 2.3, s * 1.0], 0.045, paint, 7);
    b.rod(body, [2.9, 3.9, s * 0.45], [3.2, 2.3, s * 1.0], 0.045, paint, 7);
    b.rod(bright, [-4.3, 3.62, s * 0.78], [6.3, 3.62, s * 0.78], 0.024, steel, 6);
    b.rod(black, [-4.2, 2.5, s * 0.98], [4.6, 2.38, s * 0.98], 0.05, satin, 7);
    // Running board
    b.box(body, [0.6, 1.98, s * 1.18], [9.2, 0.06, 0.72], paint);
    b.box(red, [0.6, 1.9, s * 1.52], [9.2, 0.1, 0.04], satin);
    b.box(body, [5.85, 1.62, s * 1.16], [1.6, 0.06, 0.8], paint, [0, 0, -0.36]);
    // Cylinders
    b.cyl(black, [5.05, 0.98, s * 1.16], 0.42, 1.25, 'x', satin, 24);
    b.cyl(black, [5.05, 1.5, s * 1.1], 0.24, 1.45, 'x', satin, 18);
    b.cyl(bright, [5.72, 0.98, s * 1.16], 0.34, 0.05, 'x', steel, 20);
    b.rod(black, [5.4, 1.7, s * 0.95], [5.5, 2.7, s * 0.72], 0.11, satin, 9);
    b.box(bright, [3.3, 1.13, s * 1.16], [2.2, 0.07, 0.1], steel);
    // Smoke deflectors
    b.box(body, [5.7, 3.35, s * 1.34], [1.5, 0.95, 0.04], paint, [s * -0.06, 0, 0]);
    for (const x of [5.2, 6.2]) b.rod(black, [x, 3.3, s * 0.85], [x, 3.4, s * 1.33], 0.03, satin, 5);
    // Lamps with wartime hoods
    b.cyl(black, [6.6, 1.9, s * 0.92], 0.2, 0.2, 'x', satin, 18);
    b.cyl(0xffe9bd, [6.71, 1.86, s * 0.92], 0.13, 0.03, 'x', warm, 16);
    b.box(black, [6.8, 2.0, s * 0.92], [0.24, 0.04, 0.34], satin, [0, 0, -0.2]);
    // Cab
    b.box(body, [-5.55, 2.55, s * 1.42], [2.3, 1.35, 0.05], paint);
    b.box(body, [-5.55, 3.98, s * 1.42], [2.3, 0.2, 0.05], paint);
    for (const x of [-6.6, -5.55, -4.5]) b.box(body, [x, 3.55, s * 1.42], [0.2, 0.75, 0.05], paint);
    for (const x of [-6.05, -5.02]) b.box(0xffffff, [x, 3.55, s * 1.4], [0.86, 0.68, 0.02], tinted);
    b.box(body, [-5.55, 4.17, s * 1.0], [2.9, 0.07, 1.0], satin, [s * 0.32, 0, 0]);
    kit.sign(b, '52 7415', [-5.55, 2.66, s * 1.452], [1.25, 0.3], { ink: '#e2ddcb', back: 'none', turn: s > 0 ? 0 : Math.PI });
    kit.sign(b, 'DR', [-5.55, 3.02, s * 1.452], [0.42, 0.24], { ink: '#e2ddcb', back: 'none', turn: s > 0 ? 0 : Math.PI });
    for (const y of [0.55, 0.95, 1.4]) b.box(black, [-5.5, y, s * 1.34], [0.6, 0.05, 0.3], satin);
    for (const x of [-5.82, -5.18]) b.box(red, [x, 1.1, s * 1.42], [0.05, 1.3, 0.05], satin);
    b.rod(bright, [-4.35, 1.9, s * 1.48], [-4.35, 3.4, s * 1.48], 0.02, steel, 5);
  }
  b.box(body, [-4.4, 2.95, 0], [0.06, 2.1, 2.84], paint);
  b.box(body, [-6.68, 2.6, 0], [0.06, 1.4, 2.84], paint);
  b.box(body, [-5.55, 4.3, 0], [2.9, 0.08, 1.2], satin);
  b.box(black, [-5.4, 4.4, 0], [1.1, 0.14, 0.8], satin);
  b.box(0x2a1c14, [-4.52, 2.6, 0], [0.12, 1.1, 1.4], matte);
  b.box(0xff8a30, [-4.6, 2.05, 0], [0.03, 0.3, 0.5], warm);
  b.box(0x4b3b2c, [-5.5, 1.85, 0], [2.2, 0.08, 2.7], matte);
  // The driver leans out
  b.ball(0x2b3036, [-5.02, 2.95, 1.25], [0.2, 0.3, 0.2], matte);
  b.ball(0xc49672, [-5.0, 3.4, 1.42], [0.1, 0.13, 0.1], matte);
  b.cyl(0x1f2327, [-5.0, 3.52, 1.42], 0.12, 0.07, 'y', matte, 12);
  // Air pump and tank
  b.cyl(black, [3.9, 2.5, 1.12], 0.2, 0.9, 'y', satin, 14); b.cyl(black, [3.9, 2.5, 1.12], 0.23, 0.12, 'y', satin, 14);
  b.cyl(black, [-0.4, 1.62, -1.2], 0.24, 1.8, 'x', satin, 16);
  // Leading axle
  const lead = kit.moving({ x: 5.6, y: 0.425, radius: 0.425 }, 'Leading axle');
  const wheel = (w, r, z, weight) => {
    w.ring(bright, [0, 0, z], r - 0.05, 0.06, 'z', steel); w.ring(red, [0, 0, z], r - 0.13, 0.06, 'z', satin);
    const n = r > 0.5 ? 7 : 5;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, c = Math.cos(a) * (r - 0.1), k = Math.sin(a) * (r - 0.1); w.rod(red, [-c, -k, z], [c, k, z], 0.034, satin, 5); }
    w.cyl(red, [0, 0, z], 0.15, 0.17, 'z', satin, 14);
    if (weight) { const a = z > 0 ? Math.PI : Math.PI * 1.5; w.box(red, [Math.cos(a) * (r - 0.24), Math.sin(a) * (r - 0.24), z], [0.24, 0.62, 0.1], satin, [0, 0, a]); }
  };
  for (const z of [-0.76, 0.76]) wheel(lead, 0.425, z);
  lead.cyl(black, [0, 0, 0], 0.08, 1.5, 'z', blackIron, 10);
  X.forEach((x, i) => {
    const w = kit.moving({ x, y: R, radius: R }, 'Driving axle ' + (i + 1));
    for (const z of [-0.76, 0.76]) wheel(w, R, z, true);
    w.cyl(black, [0, 0, 0], 0.09, 1.5, 'z', blackIron, 10);
    w.cyl(bright, [C, 0, 0.95], 0.08, 0.3, 'z', steel, 12);
    w.cyl(bright, [0, C, -0.95], 0.08, 0.3, 'z', steel, 12);
  });
  for (const s of [1, -1]) {
    const phase = s > 0 ? 0 : Math.PI / 2, axle = { x: X[2], y: R, radius: R, crank: C, phase };
    const rod = kit.moving({ ...axle, does: 'circle' }, 'Coupling rod');
    rod.box(bright, [0, 0, s * 0.98], [6.75, 0.13, 0.06], steel);
    for (const x of X) rod.cyl(bright, [x - X[2], 0, s * 0.98], 0.15, 0.09, 'z', steel, 14);
    const main = kit.moving({ ...axle, does: 'link', length: 2.75, rise: 0.28 }, 'Main rod');
    main.box(bright, [1.375, 0, s * 1.1], [2.75, 0.15, 0.06], steel);
    main.cyl(bright, [0, 0, s * 1.1], 0.16, 0.1, 'z', steel, 14);
    const piston = kit.moving({ ...axle, does: 'slide', length: 2.75, rise: 0.28 }, 'Crosshead');
    piston.box(bright, [X[2] + 2.75, 0.98, s * 1.16], [0.34, 0.3, 0.16], steel);
    piston.rod(bright, [X[2] + 2.75, 0.98, s * 1.16], [X[2] + 4.1, 0.98, s * 1.16], 0.04, steel, 8);
  }
}
