import { PI, profile, trackRun, arcPts, roadWheel, star, beamCross, olive, camo, burnt, flash, ONE, O } from './shapes.js';

// Both tanks point towards +x here. The model files turn them to +z.
const turretMove = (b, wreck, at, start, draw) =>
  wreck ? draw() : b.move({ does: 'sway', at, axis: 'y', angle: 0.22, seconds: 13, start }, draw);

export function sherman(kit, b, { wreck = false, start = 0, fire = false } = {}) {
  const f = kit.finish, m = wreck ? burnt(kit) : olive(kit), c = 0x575b3c, rub = f.matte, iron = f.blackIron;
  const T = 0x4b463c;
  // Hull
  b.add(profile(kit, [[-2.85, 1.0], [-2.95, 1.75], [-1.3, 1.92], [1.3, 1.92], [2.42, 1.12], [2.35, 1.0]], 2.62), c, O, ONE, m);
  b.add(profile(kit, [[-2.6, 0.42], [-2.95, 0.7], [-2.85, 1.1], [2.4, 1.1], [2.8, 0.85], [2.72, 0.55], [2.4, 0.42]], 1.6), c, O, ONE, m);
  b.cyl(c, [2.5, 0.74, 0], 0.34, 1.62, 'z', m, 18);
  // Hatches, periscopes, lamps, tow points
  for (const z of [-0.62, 0.62]) {
    b.round(c, [1.05, 1.97, z], [0.62, 0.09, 0.5], 0.04, m);
    b.box(0x2a2a26, [1.42, 1.98, z], [0.1, 0.1, 0.22], iron);
    b.cyl(c, [2.05, 1.55, z * 1.62], 0.09, 0.12, 'x', m, 10);
    b.box(c, [2.88, 0.62, z * 0.8], [0.16, 0.2, 0.08], m);
    b.box(c, [-3.0, 0.7, z * 0.8], [0.16, 0.2, 0.08], m);
  }
  b.ball(c, [1.95, 1.5, -0.62], [0.17, 0.17, 0.17], m);
  b.rod(0x26262a, [2.0, 1.52, -0.62], [2.5, 1.56, -0.62], 0.022, iron, 6);
  // Engine deck
  for (let i = 0; i < 9; i++) b.box(0x3f432f, [-2.5 + i * 0.13, 1.87 + i * 0.013, 0], [0.05, 0.05, 1.5], m);
  // Running gear
  for (const s of [-1, 1]) {
    const z = s * 1.06;
    for (const bx of [-1.55, -0.05, 1.45]) {
      for (const d of [-0.32, 0.32]) roadWheel(b, bx + d, 0.33, z, 0.255, 0.36, c, m, rub);
      b.box(c, [bx, 0.62, z + s * 0.1], [0.34, 0.42, 0.26], m);
      b.rod(c, [bx - 0.32, 0.33, z + s * 0.21], [bx, 0.6, z + s * 0.21], 0.05, m, 6);
      b.rod(c, [bx + 0.32, 0.33, z + s * 0.21], [bx, 0.6, z + s * 0.21], 0.05, m, 6);
      b.cyl(c, [bx - 0.12, 0.92, z], 0.1, 0.36, 'z', m, 10);
    }
    roadWheel(b, 2.42, 0.74, z, 0.32, 0.36, c, m, rub);
    roadWheel(b, -2.42, 0.62, z, 0.28, 0.36, c, m, rub);
    const run = [[-1.9, 0.05], [1.8, 0.05], ...arcPts(2.42, 0.74, 0.36, -55, 90, 5), [0, 1.03], ...arcPts(-2.42, 0.62, 0.33, 90, 235, 5)];
    if (!(wreck && s > 0)) trackRun(b, run, z, 0.42, m, T);
    else for (let i = 0; i < 16; i++) b.box(T, [2.2 + i * 0.2, 0.05, z + 0.1 + 0.05 * Math.sin(i)], [0.17, 0.075, 0.42], m, [0, 0.03 * i, 0]);
    b.box(c, [-0.2, 1.12, s * 1.3], [5.1, 0.05, 0.1], m);
    if (!wreck) {
      star(kit, b, [-0.75, 1.5, s * 1.32], 0.3, [0, 0, 0], f.matte);
      b.box(0xcfcbb8, [-2.2, 1.5, s * 1.318], [0.62, 0.12, 0.01], f.matte);
    }
  }
  // Turret
  const lean = wreck ? 0.5 : 0;
  turretMove(b, wreck, [0.2, 2, 0], start, () =>
    b.stamp([0.2, wreck ? 2.02 : 2.0, 0], [wreck ? 0.12 : 0, lean, 0], () => {
      b.cyl(c, [0, 0, 0], 0.95, 0.1, 'y', m, 26);
      b.add(
        kit.loft(
          [[0.04, 1.02, 1.28], [0.3, 1.06, 1.36], [0.56, 0.96, 1.26], [0.72, 0.68, 0.96]].map(([y, w, l]) =>
            Array.from({ length: 24 }, (_, i) => {
              const a = (i / 24) * PI * 2, k = Math.cos(a), q = Math.sin(a);
              return [Math.sign(k) * Math.abs(k) ** 0.75 * l - 0.18, y, Math.sign(q) * Math.abs(q) ** 0.75 * w];
            }),
          ),
          0xffffff,
        ),
        c, O, ONE, m,
      );
      b.box(c, [-0.2, 0.71, 0], [1.6, 0.06, 1.24], m);
      b.round(c, [1.16, 0.36, 0], [0.34, 0.56, 1.16], 0.1, m);
      b.rod(c, [1.2, 0.38, 0], [1.75, 0.38, 0], 0.12, m, 12);
      b.rod(c, [1.7, 0.38, 0], [3.55, 0.38 + (wreck ? -0.25 : 0.04), 0], 0.062, m, 10);
      if (fire) flash(kit, b, [1.7, 0.38, 0], [3.55, 0.42, 0], 1.3, 'gun');
      b.cyl(c, [-0.35, 0.8, -0.42], 0.33, 0.16, 'y', m, 18);
      b.cyl(c, [-0.35, 0.79, 0.45], 0.27, 0.1, 'y', m, 16);
      if (wreck) b.cyl(c, [-0.72, 1.02, -0.42], 0.3, 0.05, 'x', m, 16);
      else {
        // Commander looks out behind the heavy machine gun
        b.ball(0x474c33, [-0.38, 1.22, -0.42], [0.14, 0.12, 0.15], f.matte);
        b.ball(0xc99a78, [-0.36, 1.13, -0.42], [0.09, 0.11, 0.09], f.matte);
        b.ball(0x6d6747, [-0.38, 0.94, -0.42], [0.15, 0.13, 0.2], f.matte);
        b.rod(0x26262a, [-0.1, 0.72, 0.1], [-0.1, 1.05, 0.1], 0.025, iron, 6);
        b.box(0x26262a, [0, 1.1, 0.1], [0.5, 0.11, 0.09], iron);
        b.rod(0x26262a, [0.2, 1.1, 0.1], [1.15, 1.14, 0.1], 0.024, iron, 6);
        b.rod(0x26262a, [-1.1, 0.6, 0.6], [-1.3, 2.7, 0.65], 0.01, iron, 4);
        for (const s of [-1, 1]) star(kit, b, [-0.55, 0.36, s * 1.045], 0.26, [0, 0, 0], f.matte);
        for (const [x, z, col] of [[-1.55, -0.45, 0x7c7450], [-1.55, 0.1, 0x6c6546], [-1.55, 0.6, 0x7c7450]]) b.cyl(col, [x, 0.4, z], 0.15, 0.5, 'z', f.matte, 9);
        b.box(c, [-1.72, 0.22, 0], [0.06, 0.05, 1.7], m);
      }
    }),
  );
  if (wreck) return;
  // Sandbags on the nose, boxes and rolls on the deck
  const r = kit.random(3);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) b.ball([0x8c7f5f, 0x7e7355][k % 2], [2.22 - i * 0.3, 1.36 + i * 0.22, -0.98 + k * 0.4], [0.17, 0.1, 0.23], f.matte, [0, r() * 0.3, -0.62]);
  b.box(0x6f5a38, [-2.5, 2.08, -0.55], [0.55, 0.34, 0.75], f.boards);
  b.box(c, [-2.55, 2.04, 0.35], [0.4, 0.26, 0.5], m);
  b.cyl(0x7c7450, [-2.05, 2.06, 0.2], 0.14, 1.7, 'z', f.matte, 9);
  for (const z of [0.85, 1.05]) b.box(c, [-2.65, 2.02, z], [0.2, 0.42, 0.14], m);
}

export function panzer(kit, b, { wreck = false, start = 0, fire = false } = {}) {
  const f = kit.finish, m = wreck ? burnt(kit) : camo(kit), c = 0xa28f5e, rub = f.matte, iron = f.blackIron, T = 0x47423a;
  // Hull: stepped, with upright plates
  b.add(profile(kit, [[-2.75, 0.45], [-2.95, 0.8], [-2.8, 1.15], [2.35, 1.15], [2.8, 0.95], [2.85, 0.75], [2.5, 0.42]], 1.75), c, O, ONE, m);
  b.add(profile(kit, [[-2.8, 1.12], [-2.75, 1.6], [-1.1, 1.72], [1.5, 1.72], [1.62, 1.2], [1.6, 1.12]], 2.86), c, O, ONE, m);
  b.add(profile(kit, [[1.55, 1.12], [1.6, 1.3], [2.55, 1.14], [2.5, 1.06]], 1.8), c, O, ONE, m);
  // Driver's visor, bow gun, spare links on the nose
  b.box(c, [1.62, 1.5, -0.7], [0.08, 0.16, 0.42], m);
  b.box(0x1b1b18, [1.665, 1.49, -0.7], [0.02, 0.04, 0.3], iron);
  b.ball(c, [1.6, 1.46, 0.72], [0.16, 0.16, 0.16], m);
  b.rod(0x26262a, [1.68, 1.46, 0.72], [2.1, 1.47, 0.72], 0.022, iron, 6);
  for (let i = 0; i < 6; i++) b.box(T, [2.62, 0.98, -0.7 + i * 0.28], [0.12, 0.2, 0.24], m, [0, 0, -0.5]);
  for (const z of [-0.6, 0.6]) b.round(c, [1.15, 1.75, z], [0.55, 0.07, 0.6], 0.03, m);
  for (const s of [-1, 1]) {
    const z = s * 1.17;
    for (let i = 0; i < 8; i++) roadWheel(b, -1.95 + i * 0.52, 0.3, z, 0.235, 0.3, c, m, rub);
    for (let i = 0; i < 4; i++) b.cyl(c, [-1.6 + i * 1.05, 0.98, z], 0.11, 0.3, 'z', m, 10);
    roadWheel(b, 2.42, 0.74, z, 0.31, 0.32, c, m, rub);
    roadWheel(b, -2.55, 0.62, z, 0.27, 0.32, c, m, rub);
    const run = [[-2.1, 0.05], [1.85, 0.05], ...arcPts(2.42, 0.74, 0.35, -55, 90, 5), [0, 1.08], ...arcPts(-2.55, 0.62, 0.32, 90, 235, 5)];
    if (!(wreck && s < 0)) trackRun(b, run, z, 0.4, m, T);
    b.box(c, [-0.1, 1.17, s * 1.24], [5.5, 0.04, 0.5], m);
    // Side skirts, one plate lost
    for (let i = 0; i < 5; i++) {
      if (i === (s > 0 ? 3 : 1) || (wreck && i % 2)) continue;
      b.box(c, [-1.95 + i * 0.98, 1.05, s * (1.62 + (i === 4 ? 0.04 : 0))], [0.95, 1.0, 0.025], m, [s * -0.04, 0, wreck ? 0.12 : 0]);
    }
    b.rod(c, [-2.4, 1.6, s * 1.6], [2.4, 1.6, s * 1.6], 0.025, m, 5);
    for (const x of [-2, 0, 2]) b.rod(c, [x, 1.6, s * 1.4], [x, 1.6, s * 1.6], 0.025, m, 5);
    if (!wreck) beamCross(b, [-1, 1.2, s * 1.645], 0.38, [0, s > 0 ? 0 : PI, 0], f.matte);
  }
  // Engine deck and exhaust
  for (let i = 0; i < 6; i++) b.box(0x7c6d48, [-2.5 + i * 0.16, 1.69, 0.5], [0.06, 0.05, 0.9], m);
  b.cyl(0x4a2f20, [-3.0, 1.0, 0], 0.17, 1.2, 'z', f.matte, 12);
  // Turret
  turretMove(b, wreck, [0.15, 1.75, 0], start, () =>
    b.stamp([0.15, 1.74, 0], [wreck ? -0.1 : 0, wreck ? -0.7 : 0, 0], () => {
      b.cyl(c, [0, 0, 0], 0.88, 0.1, 'y', m, 24);
      b.add(profile(kit, [[-1.15, 0.04], [-1.05, 0.62], [0.85, 0.66], [1.1, 0.04]], 1.6), c, O, ONE, m);
      b.round(c, [1.08, 0.34, 0], [0.34, 0.5, 0.9], 0.06, m);
      b.rod(c, [1.2, 0.36, 0], [2.0, 0.36, 0], 0.1, m, 12);
      b.rod(c, [1.9, 0.36, 0], [4.55, wreck ? 0.1 : 0.42, 0], 0.056, m, 10);
      if (fire) flash(kit, b, [1.9, 0.36, 0], [4.8, 0.42, 0], 1.4, 'gun');
      b.cyl(c, [4.62, wreck ? 0.09 : 0.42, 0], 0.095, 0.34, 'x', m, 12);
      b.box(0x1b1b18, [4.62, wreck ? 0.09 : 0.42, 0], [0.09, 0.06, 0.2], iron);
      b.cyl(c, [-0.55, 0.78, 0], 0.35, 0.3, 'y', m, 18);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; b.box(0x1b1b18, [-0.55 + 0.355 * Math.cos(a), 0.8, 0.355 * Math.sin(a)], [0.03, 0.06, 0.2], iron, [0, -a, 0]); }
      b.box(c, [-1.45, 0.34, 0], [0.55, 0.46, 1.4], m);
      // Plates around the turret
      for (const s of [-1, 1]) {
        if (wreck && s > 0) continue;
        b.box(c, [-0.35, 0.34, s * 1.18], [2.0, 0.66, 0.025], m);
        b.box(c, [0.95, 0.34, s * 1.0], [0.7, 0.62, 0.025], m, [0, s * 0.5, 0]);
        b.box(c, [-1.62, 0.34, s * 0.95], [0.72, 0.66, 0.025], m, [0, -s * 0.75, 0]);
        if (!wreck) kit.sign(b, '424', [-0.45, 0.36, s * 1.205], [0.8, 0.42], { ink: '#d8d2bd', back: 'none', turn: s > 0 ? 0 : PI });
      }
      if (!wreck) {
        b.ball(0x2b2d2b, [-0.55, 1.2, 0], [0.12, 0.08, 0.13], f.matte);
        b.ball(0xc99a78, [-0.53, 1.12, 0], [0.09, 0.11, 0.09], f.matte);
        b.ball(0x2c2f2d, [-0.55, 0.95, 0], [0.14, 0.12, 0.19], f.matte);
        b.rod(0x26262a, [-2.4, 0, -0.9], [-2.5, 2.1, -0.92], 0.01, iron, 4);
      }
    }),
  );
  if (wreck) return;
  // Branches as camouflage
  const r = kit.random(9);
  for (let i = 0; i < 26; i++) {
    const x = -2.4 + r() * 4, z = (r() > 0.5 ? 1 : -1) * (0.9 + r() * 0.5), y = 1.75;
    b.rod(0x4b3b26, [x, y, z], [x + r() - 0.5, y + 0.15, z + (r() - 0.5) * 0.8], 0.014, f.matte, 4);
    b.ball([0x55602f, 0x666a33, 0x48522b][i % 3], [x + (r() - 0.5) * 0.5, y + 0.1 + r() * 0.1, z], [0.2, 0.05, 0.13], f.matte, [r(), r() * 6, r()]);
  }
}
