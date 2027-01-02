import { PI, ONE, O, camo, flash, olive, profile } from './shapes.js';
import { soldier } from './people.js';
import { runningGear } from './wheels.js';
import { handle } from './fittings.js';

function recoil(kit, b, at, angle, reach, size, seconds, draw) {
  const timing = { seconds, start: 0.39 };
  b.move({ does: 'swing', axis: 'z', at, angle: angle > 0.25 ? 0.116 : 0.029, seconds, start: timing.start + 0.25 }, () =>
    b.stamp(at, [0, 0, angle], () => {
      b.move({ does: 'pulse', ...timing, duration: 0.814, by: [-0.236, 0, 0] }, () => {
        draw();
        flash(kit, b, O, [reach, 0, 0], size, timing);
        b.cyl(0x1e1e1c, [reach + 0.001, 0, 0], 0.048, 0.009, 'x', kit.finish.matte, 10);
      });
    }));
}

function handwheel(kit, b, at, color, m) {
  b.stamp(at, 0, () => {
    b.ring(color, O, 0.148, 0.016, 'z', m, 12);
    for (const a of [0, PI / 2]) b.box(color, O, [0.286, 0.017, 0.018], m, [0, 0, a]);
    b.cyl(0x292a21, [0, 0, -0.066], 0.046, 0.178, 'z', kit.finish.satin, 8);
    b.cyl(0x292a21, [0.14, 0, 0.052], 0.019, 0.092, 'z', kit.finish.satin, 7);
  });
}

function shield(b, w, h, c, m) {
  b.box(c, O, [0.048, h, w], m);
  for (const s of [-1, 1]) {
    b.box(c, [0.026, 0, s * (w * 0.5 - 0.044)], [0.047, h, 0.043], m);
    for (const y of [-0.36, 0.02, 0.38])
      b.stone(0x554437, [0.06, h * y, s * (w * 0.5 - 0.044)], [0.024, 0.029, 0.029]);
  }
  handle(b, [-0.026, 0.21, 0], 0.16, c, m, [0, 0, PI / 2]);
}

// ---- Guns with their crews ----
export function pak(kit, b) {
  const f = kit.finish, m = camo(kit), c = 0xa28f5e;
  const { tyre } = runningGear(kit, b, c, m, false);
  for (const s of [-1, 1]) {
    tyre(0, 0.42, s * 0.92, 0.16);
    b.rod(c, [-0.15, 0.5, s * 0.25], [-3.1, 0.16, s * 1.15], 0.07, m, 6);
    b.box(c, [-3.15, 0.14, s * 1.17], [0.1, 0.3, 0.4], m);
    b.stamp([0.28, 0.98, s * 0.62], [0, s * 0.42, 0.16], () => shield(b, 0.9, 0.95, c, m));
    b.rod(0x484031, [-0.45, 0.43, s * 0.32], [-1.25, 0.35, s * 0.62], 0.102, f.satin, 7);
  }
  b.box(c, [0.42, 0.9, 0], [0.03, 0.55, 0.5], m, [0, 0, 0.16]);
  b.rod(c, [0, 0.42, -0.92], [0, 0.42, 0.92], 0.07, m, 8);
  b.box(c, [-0.35, 0.82, 0], [0.9, 0.24, 0.26], m);
  b.cyl(c, [0, 0.572, 0], 0.222, 0.376, 'y', m, 14);
  handwheel(kit, b, [-0.432, 0.854, 0.312], c, m);
  recoil(kit, b, [0, 0.95, 0], 0.024, 2.946, 0.214, 11.6, () => {
    b.box(c, [-0.72, 0, 0], [0.412, 0.266, 0.266], m);
    kit.turned(b, c, O, [[-0.579, 0.102], [0.55, 0.102], [0.802, 0.071], [2.615, 0.055],
      [2.663, 0.104], [2.946, 0.105], [2.946, 0.04]], 'x', m, 12);
    for (const x of [2.73, 2.866]) b.box(0x1b1b18, [x, 0, 0], [0.065, 0.072, 0.205], f.blackIron);
  });
  for (let i = 0; i < 7; i++) b.cyl(0x9a7b3c, [-2.2 + (i % 4) * 0.16, 0.07, 1.7 + Math.floor(i / 4) * 0.2], 0.05, 0.6, 'z', f.metal, 8);
  b.box(0x6b5b38, [-2.4, 0.16, -1.8], [0.9, 0.3, 0.4], f.boards);
  const man = (x, z, turn, o) => b.stamp([x, 0, z], turn + PI / 2, () => soldier(kit, b, { side: 'de', start: 0.48 * x, ...o }));
  man(-0.7, -0.5, 0, { pose: 'kneel', weapon: 'none' });
  man(-1.3, 0.55, 0, { pose: 'kneel', weapon: 'none' });
  man(-2.6, 0.5, -0.2, { pose: 'carry', weapon: 'shell' });
}

export function flak(kit, b) {
  const f = kit.finish, m = camo(kit), c = 0xa28f5e;
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    b.box(c, [x * 1.7, 0.2, z * 1.7], [x ? 2.6 : 0.4, 0.26, z ? 2.6 : 0.4], m);
    b.cyl(c, [x * 2.8, 0.12, z * 2.8], 0.3, 0.24, 'y', m, 14);
    b.cyl(c, [x * 2.8, 0.5, z * 2.8], 0.05, 0.6, 'y', m, 8);
  }
  b.cyl(c, [0, 0.45, 0], 0.62, 0.7, 'y', m, 20, 0.45);
  b.move({ does: 'sway', at: [0, 1, 0], axis: 'y', angle: 0.25, seconds: 17 }, () => {
    b.cyl(c, [0, 1.0, 0], 0.5, 0.45, 'y', m, 18);
    for (const z of [-0.32, 0.32]) b.add(profile(kit, [[-0.5, 1.1], [-0.35, 1.75], [0.25, 1.75], [0.45, 1.1]], 0.1), c, [0, 0, z], ONE, m);
    recoil(kit, b, [0, 1.695, 0], 0.3, 5, 0.8, 9.16, () => {
      b.box(c, [-0.4, 0, 0], [1.5, 0.3, 0.32], m);
      b.box(c, [-1.15, 0.05, 0], [0.35, 0.4, 0.4], m);
      b.rod(c, [0.2, 0, 0], [2.3, 0, 0], 0.1, m, 12);
      b.rod(c, [2.2, 0, 0], [5.0, 0, 0], 0.07, m, 12);
      b.cyl(c, [0.8, 0.28, 0], 0.07, 1.8, 'x', m, 8);
      b.cyl(c, [0.7, -0.2, 0], 0.07, 1.4, 'x', m, 8);
      for (const x of [0.38, 1.246]) b.box(c, [x, 0.051, 0], [0.122, 0.508, 0.155], m);
      b.cyl(c, [4.951, 0, 0], 0.085, 0.098, 'x', m, 14);
      for (let i = 0; i < 6; i++) b.cyl(0xd9d5c4, [1.7 + i * 0.12, 0, 0], 0.105, 0.05, 'x', f.matte, 12);
    });
    for (const s of [-1, 1]) {
      b.stamp([0.85, 1.6, s * 0.78], [0, s * 0.22, 0.22], () => shield(b, 0.95, 1.5, c, m));
      b.cyl(c, [0, 1.639, s * 0.376], 0.182, 0.107, 'z', m, 12);
      b.rod(c, [0.21, 1.166, s * 0.376], [0.635, 1.939, s * 0.691], 0.049, m, 7);
    }
    handwheel(kit, b, [-0.2, 1.4, 0.53], c, m);
    b.box(0x2e2c22, [-0.5, 0.95, 0.62], [0.3, 0.06, 0.3], f.matte);
  });
  const man = (x, z, turn, o) => b.stamp([x, 0, z], turn + PI / 2, () => soldier(kit, b, { side: 'de', start: 0.48 * x, ...o }));
  man(-1.2, 1.1, -0.4, { pose: 'kneel', weapon: 'none' });
  man(-2.2, -0.9, 0.4, { pose: 'carry', weapon: 'shell' });
  man(-1.6, 2.3, 0.2, { pose: 'point', weapon: 'none', cap: true });
  for (let i = 0; i < 8; i++) b.cyl(0x9a7b3c, [-3.0 + (i % 4) * 0.2, 0.09, -2.4 - Math.floor(i / 4) * 0.25], 0.07, 0.95, 'z', f.metal, 8);
  for (const x of [-3.6, -4.2]) b.box(0x6b5b38, [x, 0.25, 1.2], [0.5, 0.5, 1.1], f.boards, [0, 0.1 * x, 0]);
}

export function howitzer(kit, b) {
  const f = kit.finish, m = olive(kit), c = 0x575b3c;
  const { tyre } = runningGear(kit, b, c, m, false);
  for (const s of [-1, 1]) {
    tyre(0, 0.45, s * 0.88, 0.22);
    b.rod(c, [-0.2, 0.5, s * 0.25], [-3.0, 0.14, s * 1.2], 0.08, m, 6);
    b.box(c, [-3.05, 0.14, s * 1.22], [0.1, 0.34, 0.45], m);
    b.stamp([0.25, 1.05, s * 0.55], [0, 0, 0.12], () => shield(b, 0.8, 0.9, c, m));
  }
  b.rod(c, [0, 0.45, -0.88], [0, 0.45, 0.88], 0.08, m, 8);
  b.cyl(c, [-0.13, 0.591, 0], 0.24, 0.297, 'y', m, 12);
  handwheel(kit, b, [-0.364, 0.847, 0.398], c, m);
  recoil(kit, b, [-0.1, 1.03, 0], 0.5, 1.972, 0.931, 13.28, () => {
    b.box(c, [0.2, -0.1, 0], [2.3, 0.14, 0.24], m);
    kit.turned(b, c, O, [[-0.749, 0.138], [0.38, 0.138], [0.415, 0.106], [1.797, 0.081],
      [1.829, 0.106], [1.972, 0.106], [1.972, 0.042]], 'x', m, 14);
    for (const x of [-0.041, 0.781]) b.box(c, [x, 0.096, 0], [0.087, 0.327, 0.151], m);
    b.cyl(c, [0.35, 0.24, 0], 0.07, 1.3, 'x', m, 10);
    b.box(c, [-0.75, 0.06, 0], [0.34, 0.34, 0.34], m);
  });
  const man = (x, z, turn, o) => b.stamp([x, 0, z], turn + PI / 2, () => soldier(kit, b, { side: 'us', start: 0.48 * x, ...o }));
  man(-0.8, 0.75, 0, { pose: 'kneel', weapon: 'none' });
  man(-1.9, -0.6, 0.2, { pose: 'carry', weapon: 'shell' });
  man(-2.8, 0.2, 0.1, { pose: 'carry', weapon: 'none' });
  man(-2.2, 2.27, 0.1, { pose: 'point', weapon: 'none' });
  for (let i = 0; i < 9; i++) b.cyl(0x9a7b3c, [-2.4 + (i % 5) * 0.2, 0.09, -2.0 - Math.floor(i / 5) * 0.3], 0.07, 0.6, 'z', f.metal, 8);
  for (let i = 0; i < 4; i++) b.box(0x6f5a38, [-3.8, 0.2 + (i % 2) * 0.38, -1.4 + Math.floor(i / 2) * 1.0], [0.55, 0.36, 0.9], f.boards, [0, 0.06 * i, 0]);
}
