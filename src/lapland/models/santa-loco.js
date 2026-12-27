import { winter, garland, wreath, star } from '../shared/winter.js';
export const info = {
  kind: 'locomotive', type: 'steam', name: 'Santa Express engine', about: 'Red and gold steam engine with a wreath on its smokebox', color: 0xa31d1a,
  paints: [{ name: 'Gold', color: 0xd9a63a }, { name: 'Frame and cab roof', color: 0x1f3d2c }],
  length: 10.2, pivots: 4, axles: 4, axleSpan: 1.9, wheel: 0.72, gear: false, cab: [-1.2, 3.35, 1.5, 0], headlight: 4.95, chimney: [3.35, 4.2], sound: 'steam', number: '1225',
};
export default function (kit) {
  const b = kit.batch('Santa Express engine'), F = winter(kit), { paint, metal, blackIron, satin, casting, steel, glass, enamel } = kit.finish, { PI, TAU } = kit;
  const red = 0xa31d1a, gold = 0xd9a63a, green = 0x1f3d2c, black = 0x1d1e20;
  // Frame, running boards, buffer beams
  b.box(black, [0.1, 0.98, 0], [9.0, 0.42, 1.0], blackIron);
  b.box(green, [0.55, 1.42, 0], [8.0, 0.1, 2.75], paint);
  for (const s of [-1, 1]) { b.box(gold, [0.55, 1.4, s * 1.385], [8.0, 0.1, 0.03], metal); b.box(0xf4f7fb, [2.6, 1.49, s * 1.2], [3.6, 0.05, 0.3], F.snow); }
  for (const x of [-4.55, 4.6]) {
    b.box(red, [x, 1.08, 0], [0.16, 0.5, 2.6], paint);
    for (const s of [-1, 1]) { b.cyl(black, [x + Math.sign(x) * 0.25, 1.05, s * 0.87], 0.1, 0.4, 'x', blackIron, 12); b.cyl(0x6f7478, [x + Math.sign(x) * 0.46, 1.05, s * 0.87], 0.23, 0.06, 'x', steel, 20); }
  }
  // Boiler with gold bands
  b.cyl(red, [1.05, 2.42, 0], 0.86, 4.9, 'x', paint, 32);
  b.cyl(black, [3.95, 2.42, 0], 0.89, 1.15, 'x', casting, 32);
  b.ball(black, [4.5, 2.42, 0], [0.16, 0.8, 0.8], casting);
  for (const x of [-0.9, 0.5, 1.9, 3.35]) b.ring(gold, [x, 2.42, 0], 0.87, 0.035, 'x', metal);
  b.ring(gold, [4.53, 2.42, 0], 0.84, 0.035, 'x', metal);
  b.box(black, [3.95, 1.62, 0], [1.1, 0.5, 1.0], casting);
  // Chimney, domes, whistle
  b.cyl(black, [3.95 - 0.6, 3.5, 0], 0.24, 0.75, 'y', casting, 20, 0.28);
  b.ring(gold, [3.35, 3.9, 0], 0.29, 0.05, 'y', metal);
  b.cyl(gold, [1.6, 3.4, 0], 0.36, 0.42, 'y', metal, 24, 0.34);
  b.ball(gold, [1.6, 3.6, 0], [0.34, 0.26, 0.34], metal);
  b.cyl(green, [0.2, 3.36, 0], 0.33, 0.36, 'y', paint, 24, 0.3);
  b.ball(green, [0.2, 3.54, 0], [0.3, 0.18, 0.3], paint);
  for (const s of [-0.1, 0.1]) b.cyl(gold, [-1.1, 3.5, s], 0.045, 0.45, 'y', metal, 8);
  // Bell
  b.rod(gold, [2.55, 3.25, -0.2], [2.55, 3.65, -0.2], 0.03, metal, 5); b.rod(gold, [2.55, 3.25, 0.2], [2.55, 3.65, 0.2], 0.03, metal, 5); b.rod(gold, [2.55, 3.65, -0.2], [2.55, 3.65, 0.2], 0.03, metal, 5);
  b.cyl(gold, [2.55, 3.46, 0], 0.17, 0.26, 'y', metal, 14, 0.08);
  // Cab
  for (const s of [-1, 1]) {
    b.box(red, [-3.2, 1.95, s * 1.33], [2.5, 1.05, 0.08], paint);
    b.box(red, [-4.2, 2.95, s * 1.33], [0.5, 1.0, 0.08], paint);
    b.box(red, [-2.1, 2.95, s * 1.33], [0.3, 1.0, 0.08], paint);
    b.box(red, [-3.2, 3.5, s * 1.33], [2.5, 0.2, 0.08], paint);
    b.box(gold, [-3.05, 2.48, s * 1.38], [1.7, 0.06, 0.05], metal);
    for (const [y, h] of [[1.52, 0.03], [2.36, 0.03]]) b.box(gold, [-3.2, y, s * 1.38], [2.2, h, 0.02], metal);
    kit.sign(b, '1225', [-3.2, 1.94, s * 1.385], [1.2, 0.5], { ink: '#f0c865', back: 'none', turn: s > 0 ? 0 : PI });
    b.rod(gold, [-4.42, 1.5, s * 1.42], [-4.42, 3.0, s * 1.42], 0.025, metal, 6);
    for (const y of [0.62, 1.0]) b.box(black, [-4.15, y, s * 1.2], [0.4, 0.05, 0.35], blackIron);
    // Side tanks low along the boiler
    b.round(green, [-0.55, 1.95, s * 1.08], [2.8, 0.95, 0.5], 0.08, paint);
    b.box(gold, [-0.55, 2.34, s * 1.335], [2.5, 0.03, 0.02], metal); b.box(gold, [-0.55, 1.57, s * 1.335], [2.5, 0.03, 0.02], metal);
    for (const x of [-1.8, 0.7]) b.box(gold, [x, 1.955, s * 1.335], [0.03, 0.8, 0.02], metal);
    star(kit, b, [-0.55, 1.95, s * 1.34], 0.26, metal, gold);
    // Cylinders and handrail
    b.cyl(red, [3.65, 0.98, s * 1.12], 0.36, 1.05, 'x', paint, 24);
    b.cyl(gold, [4.19, 0.98, s * 1.12], 0.33, 0.06, 'x', metal, 24);
    b.cyl(black, [3.65, 1.45, s * 1.08], 0.2, 0.95, 'x', casting, 16);
    b.box(0x9aa0a4, [2.7, 1.14, s * 1.08], [1.0, 0.05, 0.12], steel); b.box(0x9aa0a4, [2.7, 0.82, s * 1.08], [1.0, 0.05, 0.12], steel);
    b.rod(gold, [-1.7, 2.88, s * 0.82], [4.3, 2.88, s * 0.82], 0.022, metal, 6);
    garland(kit, b, F, [-1.8, 3.0, s * 0.78], [1.0, 3.0, s * 0.78], { sag: 0.14, thick: 0.075 });
    garland(kit, b, F, [1.0, 3.0, s * 0.78], [3.8, 3.0, s * 0.78], { sag: 0.14, thick: 0.075 });
  }
  b.box(red, [-1.98, 2.55, 0], [0.08, 2.2, 2.7], paint);
  for (const s of [-1, 1]) b.cyl(0xffffff, [-1.92, 3.1, s * 1.06], 0.2, 0.06, 'x', glass, 18);
  b.box(0x5a1512, [-4.42, 1.95, 0], [0.08, 1.0, 2.6], paint);
  b.box(0x6a4a30, [-3.2, 1.5, 0], [2.4, 0.06, 2.5], kit.finish.boards);
  b.cyl(black, [-2.2, 2.4, 0], 0.7, 0.4, 'x', casting, 24);
  b.box(0xffffff, [-2.42, 2.15, 0], [0.04, 0.3, 0.5], F.lantern);
  for (let i = 0; i < 10; i++) { const a = -0.62 + (i / 9) * 1.24, q = 2.3; b.box(i % 9 ? green : gold, [-3.2, 1.38 + Math.cos(a) * q, Math.sin(a) * q], [3.0, 0.07, 0.34], paint, [a, 0, 0]); }
  b.box(0xf4f7fb, [-3.2, 3.75, 0], [2.85, 0.12, 1.5], F.snow);
  // Lamps, wreath and star in front
  for (const [y, z] of [[1.55, -0.95], [1.55, 0.95], [3.45, 0]]) { b.box(gold, [4.6, y, z], [0.26, 0.32, 0.28], metal); b.cyl(0xffffff, [4.75, y, z], 0.12, 0.05, 'x', kit.finish.warm, 16); }
  b.rod(gold, [4.5, 3.2, 0], [4.55, 3.35, 0], 0.04, metal, 5);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU;
    b.stone(i % 2 ? 0x2f5a37 : 0x23482b, [4.68, 2.42 + Math.cos(a) * 0.52, Math.sin(a) * 0.52], [0.11, 0.12, 0.12], F.needles, [i, 0, i]);
    if (i % 3 === 0) b.stone(0xffffff, [4.78, 2.42 + Math.cos(a) * 0.52, Math.sin(a) * 0.52], [0.04, 0.04, 0.04], F.lights);
  }
  for (const s of [-1, 1]) b.stone(0xd8332b, [4.78, 1.86, s * 0.14], [0.06, 0.1, 0.17], satin);
  // Snowplough
  for (const s of [-1, 1]) b.box(black, [4.62, 0.52, s * 0.62], [0.07, 0.62, 1.36], blackIron, [0, s * 0.32, 0]);
  // Wheels: three driving axles with rods, a small one in front
  const wheelset = (x, r, spokes, pins) => {
    const w = kit.moving({ x, y: r, radius: r }, 'Wheels');
    for (const s of [-1, 1]) {
      const z = s * 0.79;
      w.ring(red, [0, 0, z], r - 0.09, 0.075, 'z', enamel);
      w.cyl(0x8b9094, [0, 0, z], r, 0.09, 'z', steel, 36, r);
      w.cyl(black, [0, 0, z + s * 0.045], r - 0.1, 0.03, 'z', blackIron, 32);
      for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU; w.rod(red, [0, 0, z + s * 0.07], [Math.cos(a) * (r - 0.08), Math.sin(a) * (r - 0.08), z + s * 0.07], 0.035, enamel, 5); }
      w.cyl(red, [0, 0, z + s * 0.08], 0.14, 0.1, 'z', enamel, 14);
      if (pins) {
        const a = s > 0 ? 0 : PI / 2;
        w.cyl(0xb9bec2, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, z + s * 0.16], 0.07, 0.24, 'z', steel, 10);
        w.box(red, [-Math.cos(a) * 0.34, -Math.sin(a) * 0.34, z + s * 0.075], [s > 0 ? 0.24 : 0.5, s > 0 ? 0.5 : 0.24, 0.06], enamel);
      }
    }
    w.cyl(black, [0, 0, 0], 0.09, 1.6, 'z', blackIron, 10);
  };
  for (const x of [-2.1, -0.4, 1.3]) wheelset(x, 0.72, 12, true);
  wheelset(3.65, 0.42, 9, false);
  for (const s of [-1, 1]) {
    const axle = { x: -0.4, y: 0.72, radius: 0.72, crank: 0.3 }, phase = s > 0 ? {} : { phase: PI / 2 };
    const rod = kit.moving({ ...axle, does: 'circle', ...phase }, 'Coupling rod');
    rod.box(0xc4c9cc, [0, 0, s * 0.99], [3.4, 0.11, 0.05], steel);
    for (const x of [-1.7, 0, 1.7]) rod.cyl(0xc4c9cc, [x, 0, s * 0.99], 0.12, 0.08, 'z', steel, 14);
    const main = kit.moving({ ...axle, x: 1.3, does: 'link', length: 1.5, ...phase }, 'Main rod');
    main.rod(0xd2d7da, [0, 0, s * 1.08], [1.5, 0, s * 1.08], 0.055, steel, 8);
    main.cyl(0xc4c9cc, [0, 0, s * 1.08], 0.13, 0.07, 'z', steel, 14);
  }
}
