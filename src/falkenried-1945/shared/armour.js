import { runningGear, underbody } from './wheels.js';
import { PI, profile, arcPts, star, beamCross, olive, camo, burnt, flash, sack, ONE, O } from './shapes.js';

import { crew } from './people.js';
import { can, handle, light, roll, tow } from './fittings.js';

// Both tanks point towards +x. One clock for the gunner's sweep, the
// barrel, the flash and the return to battery. A wreck or load stays put.
function traverse(b, at, timing, draw) {
  if (!timing) return draw();
  b.move({ does: 'swing', axis: 'y', angle: 0.235, at,
    seconds: timing.seconds, start: timing.start + 0.25 }, draw);
}

function cannon(kit, b, color, m, long, wreck, timing) {
  const f = kit.finish, y = long ? 0.36 : 0.38, x = 1.14, origin = [x, y, 0];
  const l = long ? (wreck ? 3.56 : 3.66) : 2.41, r = long ? 0.065 : 0.073;
  const tube = () => {
    kit.turned(b, color, O, [[0.08, 0.104], [0.483, 0.108], [0.521, 0.094], [0.811, 0.09], [0.832, 0.077],
      [l - 0.127, r], [l - 0.117, r + 0.012], [l, r + 0.012], [l, r * 0.63]], 'x', m, 14);
    if (long) {
      kit.turned(b, color, O, [[l - 0.405, r], [l - 0.343, 0.107], [l - 0.09, 0.116],
        [l - 0.076, 0.098], [l - 0.029, 0.104], [l, 0.093], [l, 0.049]], 'x', m, 12);
      for (const q of [0.137, 0.261]) b.box(0x171715, [l - q, 0, 0], [0.078, 0.093, 0.214], f.blackIron);
    }
    b.cyl(0x151613, [l - 0.016, 0, 0], r * 0.77, 0.016, 'x', f.matte, 12);
    if (timing) flash(kit, b, O, [l, 0, 0], long ? 1.39 : 1.24, timing);
  };
  const cradle = () => b.stamp(origin, [0, 0, wreck ? -0.084 : 0.017], () => {
    b.round(color, [0, 0, 0], [0.37, 0.54, long ? 0.89 : 1.16], 0.088, m);
    kit.turned(b, color, O, [[0.176, 0.221], [0.239, 0.221], [0.36, 0.161],
      [0.51, 0.147], [0.518, 0.102]], 'x', m, 14);
    for (const z of [-0.338, 0.338]) for (const h of [-0.158, 0.158])
      b.cyl(0x504e43, [0.19, h, z], 0.029, 0.041, 'x', f.satin, 6);
    if (timing) b.move({ does: 'pulse', ...timing, duration: 0.83, by: [-0.277, 0, 0] }, tube);
    else tube();
  });
  if (timing) b.move({ does: 'swing', axis: 'z', at: origin, angle: 0.064, seconds: timing.seconds, start: timing.start + 0.25 }, cradle);
  else cradle();
}

function cupola(kit, b, at, color, m, us, open) {
  const f = kit.finish;
  b.stamp(at, 0, () => {
    b.cyl(0x21221e, O, 0.334, 0.035, 'y', f.matte, 18);
    kit.turned(b, color, O, [[-0.012, 0.365], [0.04, 0.361], [0.062, 0.319], [0.062, 0.275]], 'y', m, 18);
    if (!open) {
      b.cyl(color, [0, 0.072, 0], 0.307, 0.048, 'y', m, 18);
      handle(b, [0, 0.091, 0], 0.21, color, m);
      return;
    }
    b.stamp([-0.364, 0.307, 0], [0, 0, 0.241], () => {
      b.cyl(color, O, 0.301, 0.061, 'x', m, 16);
      b.cyl(0x332e27, [0.036, 0, 0], 0.235, 0.021, 'x', f.matte, 16);
      handle(b, [-0.041, 0, 0], 0.166, color, m, [0, 0, PI / 2]);
    });
    // The commander's hands rest on the binoculars at the rim.
    for (const z of [-0.08, 0.08]) b.cyl(0x252420, [0.328, 0.128, z], 0.053, 0.164, 'x', f.satin, 9, 0.037);
    b.box(0x252420, [0.319, 0.13, 0], [0.088, 0.058, 0.155], f.satin);
    crew(kit, b, [0, 0.102, 0], us ? 'us' : 'de', PI / 2, true);
  });
}

export function sherman(kit, b, { wreck = false, start = 0, fire = false, moving = false, timing = fire ? { seconds: 12.6, start } : null } = {}) {
  if (!moving) underbody(kit, b, 6.28, 2.69);
  const f = kit.finish, m = wreck ? burnt(kit) : olive(kit), c = 0x575b3c, iron = f.blackIron;
  const { wheel, track } = runningGear(kit, b, c, m, moving, wreck);
  const T = 0x4b463c;
  // Hull
  b.add(profile(kit, [[-2.85, 1.0], [-2.95, 1.75], [-1.3, 1.92], [1.3, 1.92], [2.42, 1.12], [2.35, 1.0]], 2.62), c, O, ONE, m);
  b.add(profile(kit, [[-2.6, 0.42], [-2.95, 0.7], [-2.85, 1.1], [2.4, 1.1], [2.8, 0.85], [2.72, 0.55], [2.4, 0.42]], 1.6), c, O, ONE, m);
  b.cyl(c, [2.5, 0.74, 0], 0.34, 1.62, 'z', m, 18);
  // Hatches, periscopes, lamps, tow points
  for (const z of [-0.62, 0.62]) {
    b.round(c, [1.05, 1.97, z], [0.62, 0.09, 0.5], 0.04, m);
    b.box(0x2a2a26, [1.42, 1.98, z], [0.1, 0.1, 0.22], iron);
    handle(b, [1.035, 2.013, z], 0.218, c, m);
    if (!wreck) {
      light(kit, b, [2.12, 1.668, z * 1.73], 0.092, c, m, z < 0);
      handle(b, [2.066, 1.49, z * 1.73], 0.31, c, m, PI / 2, 0.313);
    }
    tow(b, 2.814, 0.657, z, c, m);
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
      for (const d of [-0.32, 0.32]) wheel(bx + d, 0.33, z, 0.255, 0.36);
      // Vertical spring housing, two swing arms and an offset return roller.
      b.box(0x424536, [bx, 0.69, s * 0.998], [0.39, 0.53, 0.444], m);
      b.box(c, [bx, 0.654, s * 1.24], [0.42, 0.339, 0.066], m);
      b.box(c, [bx, 0.814, s * 1.27], [0.47, 0.049, 0.116], m);
      b.cyl(c, [bx, 0.569, s * 1.279], 0.113, 0.077, 'z', m, 8);
      for (const sign of [-1, 1]) {
        b.rod(c, [bx + sign * 0.32, 0.33, s * 1.268], [bx, 0.569, s * 1.268], 0.062, m, 6);
        b.cyl(0x706c50, [bx + sign * 0.32, 0.33, s * 1.287], 0.073, 0.095, 'z', m, 8);
        b.box(0x30322a, [bx + sign * 0.11, 0.698, s * 1.273], [0.075, 0.127, 0.01], m);
      }
      b.cyl(0x32322a, [bx - 0.261, 0.878, z], 0.105, 0.36, 'z', f.matte, 10);
      b.rod(c, [bx - 0.261, 0.878, s * 1.249], [bx + 0.092, 0.782, s * 1.249], 0.048, m, 5);
    }
    wheel(2.42, 0.74, z, 0.32, 0.36, true);
    wheel(-2.42, 0.62, z, 0.28, 0.36);
    const run = [[-1.9, 0.05], [1.8, 0.05], ...arcPts(2.42, 0.74, 0.36, -55, 90, 5), [0, 1.03], ...arcPts(-2.42, 0.62, 0.33, 90, 235, 5)];
    if (!(wreck && s > 0)) track(run, z, 0.42);
    else for (let i = 0; i < 16; i++) b.box(T, [2.2 + i * 0.2, 0.05, z + 0.1 + 0.05 * Math.sin(i)], [0.17, 0.075, 0.42], m, [0, 0.03 * i, 0]);
    b.box(c, [-0.2, 1.12, s * 1.3], [5.1, 0.05, 0.1], m);
    if (!wreck) {
      star(kit, b, [-0.75, 1.5, s * 1.32], 0.3, [0, 0, 0], f.matte);
      b.plane(0xffffff, [-2.16, 1.494, s * 1.32], 1.05, 0.229, kit.lettering('USA  3032186', '#e4dfc9'), [0, s > 0 ? 0 : PI, 0]);
      // Welded-on armour and small stowage loops on the sponson.
      for (const x of [0.148, 1.064]) {
        const plate = profile(kit, [[-0.412, 0], [-0.412, 0.526], [0.219, 0.526], [0.412, 0.397], [0.412, 0]], 0.023);
        b.add(plate, 0x5c6041, [x, 1.241, s * 1.32], ONE, m);
        b.box(0x434633, [x, 1.243, s * 1.327], [0.83, 0.021, 0.022], m);
        b.box(0x787454, [x - 0.098, 1.766, s * 1.325], [0.635, 0.017, 0.019], m);
      }
      for (let k = 0; k < 5; k++) handle(b, [-2.36 + k * 0.88, 1.122, s * 1.303], 0.184, c, m, [s * PI / 2, 0, 0], 0.029);
      b.box(0x2f2c2a, [-2.637, 1.001, s * 1.067], [0.042, 0.483, 0.446], f.matte, [0, 0, 0.36]);
    }
  }
  // Turret
  const lean = wreck ? 0.5 : 0;
  traverse(b, [0.2, 2, 0], timing, () =>
    b.stamp([0.2, wreck ? 2.02 : 2.0, 0], [wreck ? 0.12 : 0, lean, 0], () => {
      b.cyl(c, [0, 0, 0], 0.95, 0.1, 'y', m, 26);
      b.add(
        kit.loft(
          [[0.04, 1.02, 1.28], [0.3, 1.06, 1.36], [0.56, 0.96, 1.26], [0.72, 0.68, 0.96], [0.731, 0.2, 0.25]].map(([y, w, l]) =>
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
      cannon(kit, b, c, m, false, wreck, timing);
      cupola(kit, b, [-0.35, 0.794, -0.42], c, m, true, !wreck);
      handle(b, [-0.35, 0.842, 0.45], 0.23, c, m);
      b.box(0x282820, [0.389, 0.746, 0.405], [0.152, 0.117, 0.24], iron);
      b.box(c, [0.401, 0.806, 0.405], [0.181, 0.04, 0.27], m);
      b.cyl(c, [-0.35, 0.79, 0.45], 0.27, 0.1, 'y', m, 16);
      if (wreck) b.cyl(c, [-0.72, 1.02, -0.42], 0.3, 0.05, 'x', m, 16);
      else {
        // Commander looks out behind the heavy machine gun
        b.rod(0x26262a, [-0.1, 0.72, 0.1], [-0.1, 1.05, 0.1], 0.025, iron, 6);
        b.box(0x26262a, [0, 1.1, 0.1], [0.5, 0.11, 0.09], iron);
        b.rod(0x26262a, [0.2, 1.1, 0.1], [1.15, 1.14, 0.1], 0.024, iron, 6);
        b.rod(0x26262a, [-1.1, 0.6, 0.6], [-1.3, 2.7, 0.65], 0.01, iron, 4);
        for (const s of [-1, 1]) {
          star(kit, b, [-0.55, 0.36, s * 1.045], 0.26, [0, 0, 0], f.matte);
          handle(b, [0.324, 0.558, s * 0.902], 0.305, c, m, [s * 1.2, 0, 0], 0.135);
          b.box(0x42462e, [0.157, 0.352, s * 1.018], [0.39, 0.241, 0.096], m);
          b.box(c, [0.157, 0.352, s * 1.07], [0.351, 0.205, 0.05], m);
          b.cyl(0x686a4b, [0.157, 0.458, s * 1.087], 0.029, 0.255, 'x', m, 6);
        }
        roll(kit, b, [-1.593, 0.396, 0], 1.593, 0.164, 0x7d7452);
        b.box(0x4a5036, [-0.02, 1.07, 0.245], [0.32, 0.177, 0.137], m);
        b.cyl(0x34362f, [0.367, 1.108, 0.1], 0.052, 0.279, 'x', iron, 9);
        b.box(c, [-1.72, 0.22, 0], [0.06, 0.05, 1.7], m);
      }
    }),
  );
  if (wreck) return;
  // Sandbags on the nose, boxes and rolls on the deck
  const r = kit.random(3), bag = sack(kit);
  b.stamp([2.23, 1.36, 0], [0, 0, -0.62], () => {
    b.box(0x484939, [0.164, -0.028, 0], [0.061, 0.17, 2.337], m);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) {
      if (i === 1 && !k) continue;
      b.add(bag, [0x87785b, 0x73684e, 0x918264][(i + k) % 3],
        [-i * 0.339 - 0.029, r() * 0.035, -0.832 + k * 0.55 + (r() - 0.5) * 0.085],
        [0.299, 0.139, 0.192], f.matte, [0, PI / 2 + r() * 0.186 - 0.093, r() * 0.17 - 0.085]);
    }
  });
  b.box(0x6f5a38, [-2.5, 2.08, -0.55], [0.55, 0.34, 0.75], f.boards);
  b.box(c, [-2.55, 2.04, 0.35], [0.4, 0.26, 0.5], m);
  for (const z of [-0.797, -0.315]) b.box(0x312f23, [-2.5, 2.09, z], [0.56, 0.352, 0.043], m);
  roll(kit, b, [-2.05, 2.06, 0.2], 1.7, 0.16, 0x7c7450);
  can(kit, b, [-2.657, 2.057, 0.93], c, m, PI);
}

export function panzer(kit, b, { wreck = false, start = 0, fire = false, moving = false, timing = fire ? { seconds: 14.7, start } : null } = {}) {
  if (!moving) underbody(kit, b, 6.85, 3.26);
  const f = kit.finish, m = wreck ? burnt(kit) : camo(kit), c = 0xa28f5e, iron = f.blackIron, T = 0x47423a;
  const { wheel, track } = runningGear(kit, b, c, m, moving, wreck);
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
    for (let i = 0; i < 8; i++) wheel(-1.95 + i * 0.52, 0.3, z, 0.235, 0.3);
    for (let i = 0; i < 4; i++) {
      const x = -1.69 + i * 1.04;
      b.cyl(0x414034, [x, 0.931, z], 0.108, 0.31, 'z', m, 10);
      b.box(0x4a483c, [x, 0.599, s * 0.997], [0.519, 0.157, 0.278], m);
      b.cyl(c, [x, 0.514, z], 0.082, 0.403, 'z', m, 8);
      for (const sign of [-1, 1]) b.rod(0x786948, [x, 0.515, s * 1.168], [x + 0.26 * sign, 0.3, s * 1.168], 0.045, m, 5);
    }
    wheel(2.42, 0.74, z, 0.31, 0.32, true);
    wheel(-2.55, 0.62, z, 0.27, 0.32);
    const run = [[-2.1, 0.05], [1.85, 0.05], ...arcPts(2.42, 0.74, 0.35, -55, 90, 5), [0, 1.08], ...arcPts(-2.55, 0.62, 0.32, 90, 235, 5)];
    if (!(wreck && s < 0)) track(run, z, 0.4);
    b.box(c, [-0.1, 1.17, s * 1.24], [5.5, 0.04, 0.5], m);
    b.box(0x262923, [-0.068, 1.122, s * 1.385], [5.464, 0.041, 0.047], iron);
    if (!wreck) {
      tow(b, 2.762, 0.816, 0.69 * s, c, m);
      handle(b, [1.151, 1.793, s * 0.6], 0.232, c, m, PI / 2);
      light(kit, b, [2.416, 1.35, s * 1.27], 0.091, c, m, true);
    }
    // Side skirts, one plate lost
    for (let i = 0; i < 5; i++) {
      if (i === (s > 0 ? 3 : 1) || (wreck && i % 2)) continue;
      const x = -1.95 + i * 0.98;
      if (!wreck) for (const sign of [-1, 1]) {
        const z = s * (i === 4 ? 1.669 : 1.642);
        b.box(0x645740, [x + 0.265 * sign, 1.529, z], [0.078, 0.209, 0.04], f.satin);
        b.stone(0xafa180, [x + 0.265 * sign, 1.467, z + s * 0.02], [0.026, 0.026, 0.022], f.satin);
      }
      b.box(c, [x, 1.05, s * (1.62 + (i === 4 ? 0.04 : 0))], [0.95, 1.0, 0.025], m, [s * -0.04, 0, wreck ? 0.12 : 0]);
    }
    b.rod(c, [-2.4, 1.6, s * 1.6], [2.4, 1.6, s * 1.6], 0.025, m, 5);
    for (const x of [-2, 0, 2]) b.rod(c, [x, x === 2 ? 1.155 : 1.53, s * 1.4], [x, 1.6, s * 1.6], 0.025, m, 5);
    if (!wreck) beamCross(b, [s > 0 ? -0.97 : 0.99, 1.2, s * 1.645], 0.38, [0, s > 0 ? 0 : PI, 0], f.matte);
  }
  // Engine deck and exhaust
  for (let i = 0; i < 6; i++) b.box(0x7c6d48, [-2.5 + i * 0.16, 1.69, 0.5], [0.06, 0.05, 0.9], m);
  b.cyl(0x4a2f20, [-3.0, 1.0, 0], 0.17, 1.2, 'z', f.matte, 12);
  for (const s of [-1, 1]) {
    b.cyl(0x604e37, [-3, 1, s * 0.448], 0.189, 0.054, 'z', f.satin, 12);
    b.rod(0x463c2d, [-2.784, 1.252, s * 0.475], [-3, 1.083, s * 0.475], 0.057, m, 6);
  }
  // The aerial is attached to the engine deck and stays put as the turret turns.
  if (!wreck) {
    b.cyl(0x413b32, [-2.463, 1.698, -1.109], 0.062, 0.185, 'y', iron, 8);
    b.rod(0x26262a, [-2.463, 1.783, -1.109], [-2.636, 3.84, -1.166], 0.01, iron, 4);
    b.box(c, [-2.464, 1.661, -0.447], [0.506, 0.087, 0.824], m);
    handle(b, [-2.508, 1.695, -0.417], 0.214, c, m);
  }
  // Turret
  traverse(b, [0.15, 1.75, 0], timing, () =>
    b.stamp([0.15, 1.74, 0], [wreck ? -0.1 : 0, wreck ? -0.7 : 0, 0], () => {
      b.cyl(c, [0, 0, 0], 0.88, 0.1, 'y', m, 24);
      b.add(profile(kit, [[-1.15, 0.04], [-1.05, 0.62], [0.85, 0.66], [1.1, 0.04]], 1.6), c, O, ONE, m);
      cannon(kit, b, c, m, true, wreck, timing);
      cupola(kit, b, [-0.55, 0.92, 0], c, m, false, !!timing);
      b.cyl(c, [-0.55, 0.78, 0], 0.35, 0.3, 'y', m, 18);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; b.box(0x1b1b18, [-0.55 + 0.355 * Math.cos(a), 0.8, 0.355 * Math.sin(a)], [0.03, 0.06, 0.2], iron, [0, -a, 0]); }
      b.box(c, [-1.45, 0.34, 0], [0.55, 0.46, 1.4], m);
      b.box(0x82744d, [-1.45, 0.583, 0], [0.581, 0.057, 1.45], m);
      b.cyl(c, [0.264, 0.671, 0.266], 0.155, 0.079, 'y', m, 12);
      b.cyl(0x242521, [0.264, 0.718, 0.266], 0.126, 0.026, 'y', iron, 12);
      b.cyl(c, [0.264, 0.739, 0.266], 0.158, 0.019, 'y', m, 12);
      // Plates around the turret
      for (const s of [-1, 1]) {
        if (wreck && s > 0) continue;
        b.box(c, [-0.35, 0.34, s * 1.18], [2.0, 0.66, 0.025], m);
        b.box(c, [0.95, 0.34, s * 1.0], [0.7, 0.62, 0.025], m, [0, s * 0.5, 0]);
        b.box(c, [-1.62, 0.34, s * 0.95], [0.72, 0.66, 0.025], m, [0, -s * 0.75, 0]);
        handle(b, [-0.182, 0.637, s * 0.626], 0.351, c, m);
        for (const x of [-1.097, 0.377]) {
          b.box(c, [x, 0.604, s * 0.91], [0.053, 0.061, 0.574], m);
          b.cyl(0x524d3e, [x, 0.597, s * 1.199], 0.028, 0.031, 'z', f.satin, 6);
        }
        for (const x of [-0.886, 0.101]) {
          b.box(0x756842, [x, 0.336, s * 1.192], [0.017, 0.647, 0.018], m);
          for (const y of [0.128, 0.553]) b.box(c, [x, y, s * 1.201], [0.053, 0.089, 0.032], m);
        }
        if (!wreck) kit.sign(b, '424', [-0.45, 0.36, s * 1.154], [0.928, 0.424], { ink: '#d8d2bd', back: 'none', turn: s > 0 ? 0 : PI });
      }
    }),
  );
  if (wreck) return;
  // Leafy branches tied to the skirt rails.
  const r = kit.random(9);
  for (const s of [-1, 1]) for (const x of [-2.12, -1.77, -1.36, 1.16, 1.71, 2.046]) {
    const dx = 0.27 + r() * 0.205, dy = 0.118 + r() * 0.196, dz = 0.112 + r() * 0.193;
    const point = (k) => [x - dx * k, 1.6 + dy * k, s * (1.597 - dz * k)];
    b.rod(0x4b3b26, point(0), point(1), 0.017, f.matte, 4);
    for (const t of [0.339, 0.64, 0.943]) b.stone([0x535933, 0x666a39, 0x454d2b][Math.floor(r() * 3)],
      point(t), [0.138, 0.044, 0.094], f.matte, [r(), r() * 2 - 1, -r()]);
  }
}
