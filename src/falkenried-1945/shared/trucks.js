import { PI, profile, along, arch, trackRun, arcPts, roadWheel, tyre, star, beamCross, olive, camo, soldier, ONE, O } from './shapes.js';

// Everything points towards +x here. The model files turn it to +z.
export const facing = (b, draw) => b.stamp([0, 0, 0], -PI / 2, draw);

// Head and shoulders of somebody who sits inside
export function crew(kit, b, at, side = 'us') {
  const f = kit.finish, us = side === 'us', [x, y, z] = at;
  b.ball(us ? 0x6d6747 : 0x59614f, [x, y, z], [0.14, 0.2, 0.22], f.matte);
  b.ball(0xc99a78, [x + 0.02, y + 0.3, z], [0.1, 0.12, 0.09], f.matte);
  b.ball(us ? 0x474c33 : 0x3f463e, [x, y + 0.37, z], [0.15, 0.115, 0.135], f.matte);
  b.cyl(us ? 0x474c33 : 0x3f463e, [x, y + 0.35, z], 0.15, 0.035, 'y', f.matte, 12);
}
const canvasTop = (kit, b, x1, x2, y, half, wall, rise, color) => {
  const f = kit.finish, len = x2 - x1, x = (x1 + x2) / 2;
  const pts = [[half, 0], [half, wall], ...arch(half, rise, 10, wall).slice(1, -1), [-half, wall], [-half, 0]];
  b.add(along(kit, pts, len), color, [x, y, 0], ONE, f.matte);
  const inner = pts.map(([z, h]) => [z * 0.9, h * 0.93]);
  b.add(along(kit, inner, 0.03), 0x1b1a16, [x1 - 0.01, y, 0], ONE, f.matte);
  for (let i = 0; i <= 4; i++) {
    const bx = x1 + 0.04 + (i / 4) * (len - 0.08);
    const line = [[half, wall * 0.1], [half, wall], ...arch(half, rise, 8, wall), [-half, wall], [-half, wall * 0.1]].map(([z, h]) => [bx, y + h + 0.012, z * 1.012]);
    b.pipe(color, line, 0.03, f.matte);
  }
};
const fender = (kit, b, x, z, r, w, c, m) => {
  const outer = arcPts(0, 0, r, 10, 170, 9), inner = arcPts(0, 0, r - 0.05, 170, 10, 9);
  b.add(profile(kit, [...outer, ...inner], w), c, [x, 0.42, z], ONE, m);
};

export function gmc(kit, b, { cargo = 'canvas' } = {}) {
  const f = kit.finish, m = olive(kit), c = 0x575b3c, rub = f.matte;
  b.box(0x2f3125, [-0.2, 0.78, 0], [6.2, 0.18, 0.8], m);
  for (const z of [-0.86, 0.86]) {
    tyre(b, 2.15, 0.43, z, 0.24, c, m, rub);
    for (const x of [-1.2, -2.25]) tyre(b, x, 0.43, z * 0.98, 0.46, c, m, rub);
    fender(kit, b, 2.15, z, 0.6, 0.42, c, m);
    b.box(c, [1.3, 0.62, z * 1.05], [0.75, 0.05, 0.34], m);
    b.cyl(0xd8d3bf, [2.86, 1.18, z * 0.72], 0.12, 0.08, 'x', f.warm, 14);
    b.rod(0x26262a, [1.22, 1.75, z * 1.1], [1.35, 1.9, z * 1.32], 0.015, f.blackIron, 4);
    b.cyl(0x26262a, [1.35, 1.92, z * 1.32], 0.09, 0.02, 'x', f.blackIron, 10);
  }
  b.add(profile(kit, [[1.2, 0.95], [1.2, 1.78], [2.72, 1.62], [2.82, 0.95]], 1.08), c, O, ONE, m);
  for (let i = 0; i < 9; i++) b.rod(c, [2.86, 0.9, -0.48 + i * 0.12], [2.8, 1.6, -0.48 + i * 0.12], 0.018, m, 4);
  b.box(c, [3.0, 0.72, 0], [0.12, 0.22, 1.9], m);
  // Cab
  b.add(profile(kit, [[0.1, 0.95], [0.08, 1.72], [1.24, 1.72], [1.28, 0.95]], 1.86), c, O, ONE, m);
  b.add(profile(kit, [[0.08, 1.72], [0.1, 2.42], [1.0, 2.36], [1.24, 1.72]], 1.74), 0x1d211f, O, ONE, f.satin);
  b.round(0x7c7450, [0.55, 2.42, 0], [1.12, 0.12, 1.86], 0.05, f.matte);
  for (const z of [-0.88, 0.88]) for (const [x1, x2] of [[0.1, 0.12], [1.24, 1.02]]) b.rod(c, [x1, 1.7, z], [x2, 2.4, z], 0.04, m, 5);
  b.rod(c, [1.25, 1.72, 0], [1.03, 2.38, 0], 0.025, m, 5);
  for (const s of [-1, 1]) star(kit, b, [0.68, 1.34, s * 0.94], 0.24, O, f.matte);
  // Bed
  b.box(0x4b4e35, [-1.62, 1.12, 0], [3.35, 0.12, 2.12], m);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.box(c, [-1.62, 1.28 + i * 0.17, s * 1.06], [3.35, 0.12, 0.04], m);
    for (let i = 0; i < 6; i++) b.box(c, [-3.2 + i * 0.63, 1.5, s * 1.09], [0.07, 0.8, 0.05], m);
  }
  b.box(c, [0.04, 1.5, 0], [0.05, 0.8, 2.12], m);
  if (cargo === 'canvas') canvasTop(kit, b, -3.3, 0.05, 1.85, 1.08, 0.55, 0.52, 0x756e4c);
  else {
    // Troops on the side benches
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) crew(kit, b, [-2.9 + i * 0.6, 1.95, s * 0.72], 'us');
    b.box(c, [-3.3, 1.45, 0], [0.05, 0.6, 2.1], m);
  }
}

export function opel(kit, b, { cargo = 'canvas' } = {}) {
  const f = kit.finish, m = camo(kit), c = 0xa28f5e, rub = f.matte;
  b.box(0x3a3627, [-0.2, 0.75, 0], [5.7, 0.18, 0.75], m);
  for (const z of [-0.82, 0.82]) {
    tyre(b, 1.95, 0.42, z, 0.22, c, m, rub);
    tyre(b, -1.65, 0.42, z, 0.46, c, m, rub);
    fender(kit, b, 1.98, z, 0.62, 0.38, c, m);
    b.box(c, [1.05, 0.58, z * 1.05], [0.8, 0.05, 0.3], m);
    b.ball(0x34332c, [2.42, 1.16, z * 0.86], [0.13, 0.12, 0.12], f.satin);
  }
  b.add(kit.loft([[1.05, 0.5, 0.95, 1.82], [1.6, 0.47, 0.95, 1.76], [2.25, 0.4, 0.95, 1.66], [2.55, 0.33, 0.95, 1.55]].map(([x, w, y0, y1]) =>
    [[x, y0, -w], [x, y0, w], [x, (y0 + y1) / 2, w], [x, y1 - 0.12, w * 0.96], [x, y1, w * 0.5], [x, y1 + 0.03, 0], [x, y1, -w * 0.5], [x, y1 - 0.12, -w * 0.96], [x, (y0 + y1) / 2, -w]]), 0xffffff), c, O, ONE, m);
  for (let i = 0; i < 7; i++) b.box(0x4b452f, [2.58, 1.25, -0.24 + i * 0.08], [0.03, 0.5, 0.025], m);
  b.box(c, [2.75, 0.68, 0], [0.09, 0.18, 1.8], m);
  b.add(profile(kit, [[-0.1, 0.95], [-0.12, 1.75], [1.08, 1.78], [1.12, 0.95]], 1.66), c, O, ONE, m);
  b.add(profile(kit, [[-0.12, 1.75], [-0.05, 2.32], [0.82, 2.32], [1.08, 1.78]], 1.54), 0x1d2020, O, ONE, f.satin);
  b.round(c, [0.36, 2.36, 0], [1.08, 0.14, 1.62], 0.06, m);
  for (const z of [-0.78, 0.78]) for (const [x1, x2] of [[-0.1, -0.05], [1.08, 0.83]]) b.rod(c, [x1, 1.74, z], [x2, 2.32, z], 0.045, m, 5);
  b.rod(c, [1.1, 1.78, 0], [0.84, 2.32, 0], 0.022, m, 5);
  // Wooden bed
  b.box(0x5f4a30, [-1.7, 1.12, 0], [3.1, 0.1, 2.05], f.boards);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(0x75603f, [-1.7, 1.27 + i * 0.19, s * 1.02], [3.1, 0.16, 0.05], f.boards);
  for (let i = 0; i < 3; i++) for (const x of [-3.24, -0.16]) b.box(0x75603f, [x, 1.27 + i * 0.19, 0], [0.05, 0.16, 2.05], f.boards);
  if (cargo === 'canvas') canvasTop(kit, b, -3.2, -0.2, 1.7, 1.02, 0.62, 0.36, 0x6d6a52);
  else {
    for (let i = 0; i < 7; i++) b.box([0x6f6640, 0x59543a][i % 2], [-2.8 + (i % 4) * 0.7, 1.36 + Math.floor(i / 4) * 0.36, -0.3 + (i % 2) * 0.7], [0.62, 0.34, 0.5], f.boards, [0, 0.1 * i, 0]);
    for (const [x, z] of [[-0.6, 0.6], [-0.6, -0.2]]) b.cyl(0x4b4f45, [x, 1.6, z], 0.28, 0.85, 'y', f.satin, 14);
  }
  for (const s of [-1, 1]) beamCross(b, [0.5, 1.4, s * 0.845], 0.26, [0, s > 0 ? 0 : PI, 0], f.matte);
}

export function jeep(kit, b) {
  const f = kit.finish, m = olive(kit), c = 0x575b3c, rub = f.matte;
  for (const x of [-1.02, 1.02]) for (const z of [-0.62, 0.62]) tyre(b, x, 0.37, z, 0.17, c, m, rub);
  b.add(profile(kit, [[-1.6, 0.5], [-1.6, 1.02], [-0.2, 1.02], [-0.12, 0.72], [0.38, 0.72], [0.45, 1.05], [1.45, 0.98], [1.5, 0.5]], 1.34), c, O, ONE, m);
  for (const z of [-0.62, 0.62]) { b.box(c, [1.05, 0.82, z], [0.95, 0.04, 0.3], m); b.cyl(0xd8d3bf, [1.52, 0.8, z * 0.62], 0.09, 0.04, 'x', f.warm, 12); }
  for (let i = 0; i < 7; i++) b.box(0x20221a, [1.51, 0.78, -0.2 + i * 0.065], [0.02, 0.32, 0.03], f.matte);
  b.box(c, [1.68, 0.55, 0], [0.08, 0.13, 1.45], m);
  for (const z of [-0.62, 0.62]) b.rod(c, [0.42, 1.05, z], [0.34, 1.62, z], 0.022, m, 5);
  for (const y of [1.08, 1.62]) b.rod(c, [0.42 - (y - 1.05) * 0.14, y, -0.62], [0.42 - (y - 1.05) * 0.14, y, 0.62], 0.022, m, 5);
  b.box(0xffffff, [0.38, 1.35, 0], [0.015, 0.5, 1.2], f.tinted, [0, 0, 0.14]);
  for (const z of [-0.33, 0.33]) { b.box(0x6d6747, [-0.42, 0.85, z], [0.45, 0.12, 0.45], f.matte); b.box(0x6d6747, [-0.68, 1.08, z], [0.1, 0.45, 0.45], f.matte); }
  crew(kit, b, [-0.42, 1.15, -0.33]); crew(kit, b, [-0.42, 1.15, 0.33]);
  b.ring(0x24221f, [0.12, 1.08, -0.33], 0.19, 0.018, 'x', f.matte);
  b.cyl(0x24221f, [-1.7, 0.92, 0.25], 0.36, 0.16, 'x', rub, 16);
  b.cyl(0x575b3c, [-1.74, 0.72, -0.4], 0.1, 0.34, 'y', m, 8);
  star(kit, b, [0.95, 1.035, 0], 0.27, [-PI / 2, 0, -PI / 2], f.matte);
  for (const s of [-1, 1]) star(kit, b, [-1.15, 0.8, s * 0.676], 0.15, O, f.matte);
  b.rod(0x26262a, [-1.5, 1, -0.6], [-1.7, 2.9, -0.62], 0.009, f.blackIron, 4);
}

export function kubel(kit, b) {
  const f = kit.finish, m = camo(kit), c = 0xa28f5e, rub = f.matte;
  for (const x of [-1.1, 1.12]) for (const z of [-0.66, 0.66]) tyre(b, x, 0.36, z, 0.17, c, m, rub);
  b.add(profile(kit, [[-1.75, 0.45], [-1.7, 0.95], [-1.1, 1.1], [0.55, 1.1], [0.75, 1.02], [1.6, 0.72], [1.72, 0.45]], 1.28), c, O, ONE, m);
  b.box(0x2e2c22, [-0.25, 1.105, 0], [1.5, 0.02, 1.1], f.matte);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) b.box(c, [-0.9 + i * 0.32, 0.78, s * 0.655], [0.05, 0.5, 0.03], m);
    b.box(c, [1.12, 0.78, s * 0.66], [0.8, 0.04, 0.26], m, [0, 0, -0.2]);
    b.box(c, [-1.12, 0.8, s * 0.66], [0.8, 0.04, 0.26], m, [0, 0, 0.12]);
    b.rod(c, [0.6, 1.1, s * 0.6], [0.5, 1.6, s * 0.6], 0.02, m, 5);
    b.cyl(0x34332c, [1.52, 0.95, s * 0.5], 0.08, 0.1, 'x', f.satin, 10);
  }
  b.rod(c, [0.5, 1.6, -0.6], [0.5, 1.6, 0.6], 0.02, m, 5);
  b.box(0xffffff, [0.55, 1.35, 0], [0.015, 0.46, 1.16], f.tinted, [0, 0, 0.2]);
  b.cyl(0x24221f, [1.3, 0.98, 0], 0.34, 0.17, 'y', rub, 16);
  b.cyl(0x5f5a43, [-1.05, 1.2, 0], 0.12, 1.2, 'z', f.matte, 8);
  crew(kit, b, [-0.1, 1.3, -0.32], 'de'); crew(kit, b, [-0.7, 1.3, 0.3], 'de');
  beamCross(b, [-0.3, 0.8, 0.68], 0.24, O, f.matte);
}

export function halftrack(kit, b) {
  const f = kit.finish, m = olive(kit), c = 0x575b3c, rub = f.matte;
  for (const z of [-0.88, 0.88]) {
    tyre(b, 2.05, 0.43, z, 0.24, c, m, rub);
    fender(kit, b, 2.05, z, 0.6, 0.4, c, m);
    for (let i = 0; i < 4; i++) roadWheel(b, -1.75 + i * 0.4, 0.24, z, 0.17, 0.26, c, m, rub);
    roadWheel(b, -0.05, 0.52, z, 0.26, 0.28, c, m, rub);
    roadWheel(b, -2.35, 0.46, z, 0.26, 0.28, c, m, rub);
    trackRun(b, [[-1.95, 0.04], [-0.4, 0.04], ...arcPts(-0.05, 0.52, 0.3, -60, 90, 4), ...arcPts(-2.35, 0.46, 0.3, 90, 230, 4)], z, 0.34, m, 0x2d2a25, 0.16);
    b.cyl(0xd8d3bf, [2.72, 1.35, z * 0.75], 0.1, 0.08, 'x', f.warm, 12);
  }
  b.add(profile(kit, [[0.75, 0.8], [0.75, 1.72], [2.65, 1.6], [2.72, 0.8]], 1.2), c, O, ONE, m);
  for (let i = 0; i < 7; i++) b.box(0x3f432f, [2.71, 1.18, -0.42 + i * 0.14], [0.04, 0.62, 0.05], m);
  b.cyl(c, [3.0, 0.72, 0], 0.13, 1.7, 'z', m, 10);
  b.add(profile(kit, [[-3.0, 0.85], [-3.0, 1.95], [0.1, 1.95], [0.25, 2.12], [0.72, 2.05], [0.8, 0.85]], 0.05), c, [0, 0, -0.98], ONE, m);
  b.add(profile(kit, [[-3.0, 0.85], [-3.0, 1.95], [0.1, 1.95], [0.25, 2.12], [0.72, 2.05], [0.8, 0.85]], 0.05), c, [0, 0, 0.98], ONE, m);
  b.box(c, [-3.0, 1.4, 0], [0.05, 1.1, 1.96], m);
  b.box(c, [0.76, 1.9, 0], [0.05, 0.42, 1.96], m, [0, 0, 0.1]);
  for (const z of [-0.45, 0.45]) b.box(0x1b1c18, [0.79, 1.92, z], [0.03, 0.06, 0.5], f.blackIron);
  b.box(0x3d402d, [-1.1, 0.95, 0], [3.8, 0.1, 1.9], m);
  crew(kit, b, [0.3, 1.75, -0.45]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) crew(kit, b, [-2.6 + i * 0.62, 1.8, s * 0.55]);
  // Ring mount
  b.ring(c, [-0.15, 2.25, 0.45], 0.42, 0.03, 'y', m);
  crew(kit, b, [-0.2, 2.15, 0.45]);
  b.box(0x26262a, [0.2, 2.5, 0.45], [0.5, 0.11, 0.09], f.blackIron);
  b.rod(0x26262a, [0.4, 2.5, 0.45], [1.35, 2.54, 0.45], 0.024, f.blackIron, 6);
  for (const s of [-1, 1]) {
    star(kit, b, [-1.5, 1.45, s * 1.01], 0.27, O, f.matte);
    for (let i = 0; i < 4; i++) b.round(0x7c7450, [-2.7 + i * 0.5, 1.75, s * 1.12], [0.42, 0.34, 0.2], 0.07, f.matte);
  }
}

export function hanomag(kit, b) {
  const f = kit.finish, m = camo(kit), c = 0xa28f5e, rub = f.matte;
  for (const z of [-0.84, 0.84]) {
    tyre(b, 2.1, 0.4, z, 0.2, c, m, rub);
    for (let i = 0; i < 6; i++) roadWheel(b, -2.0 + i * 0.42, 0.38, z + (i % 2 ? 0.05 : -0.05), 0.31, 0.12, c, m, rub);
    roadWheel(b, 0.65, 0.6, z, 0.28, 0.26, c, m, rub);
    trackRun(b, [[-2.05, 0.05], [0.15, 0.05], ...arcPts(0.65, 0.6, 0.32, -60, 90, 4), ...arcPts(-2.4, 0.5, 0.3, 90, 230, 4)], z, 0.28, m, 0x47423a, 0.15);
    b.box(c, [2.0, 0.92, z], [0.95, 0.04, 0.32], m, [0, 0, -0.12]);
  }
  // Angled armour: hood and open fighting room
  const ring = (x, w0, w1, y0, y1, y2) => [[x, y0, -w0], [x, y0, w0], [x, y1, w1], [x, y2, w1 * 0.72], [x, y2, -w1 * 0.72], [x, y1, -w1]];
  b.add(kit.loft([ring(0.7, 0.55, 0.86, 0.7, 1.2, 1.68), ring(2.0, 0.5, 0.7, 0.72, 1.12, 1.45), ring(2.75, 0.42, 0.5, 0.78, 1.0, 1.22)], 0xffffff), c, O, ONE, m);
  b.add(profile(kit, [[0.72, 1.62], [0.42, 1.98], [0.36, 1.98], [0.6, 1.62]], 1.5), c, O, ONE, m);
  for (const s of [-1, 1]) {
    b.box(c, [-1.15, 1.0, s * 0.86], [3.7, 0.55, 0.04], m, [s * 0.28, 0, 0]);
    b.box(c, [-1.15, 1.55, s * 0.82], [3.7, 0.72, 0.04], m, [s * -0.36, 0, 0]);
    b.box(0x1b1b18, [0.5, 1.72, s * 0.8], [0.3, 0.04, 0.05], f.blackIron);
    beamCross(b, [-1.4, 1.52, s * 0.87], 0.32, [s * -0.36, s > 0 ? 0 : PI, 0], f.matte);
    b.box(0x6b5636, [-1.0, 1.2, s * 1.05], [1.6, 0.25, 0.25], f.boards);
  }
  b.box(c, [-3.0, 1.3, 0], [0.05, 1.05, 1.5], m, [0, 0, 0.12]);
  b.box(0x39362a, [-1.1, 0.9, 0], [3.7, 0.08, 1.5], m);
  // Gun with shield, and the crew
  b.box(c, [0.35, 2.12, 0], [0.04, 0.4, 0.8], m, [0, 0, 0.25]);
  b.rod(0x26262a, [-0.1, 2.12, 0], [1.05, 2.18, 0], 0.028, f.blackIron, 6);
  crew(kit, b, [-0.4, 1.95, 0], 'de');
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) crew(kit, b, [-2.5 + i * 0.68, 1.62, s * 0.42], 'de');
}

// ---- Guns with their crews ----
export function pak(kit, b) {
  const f = kit.finish, m = camo(kit), c = 0xa28f5e;
  for (const s of [-1, 1]) {
    tyre(b, 0, 0.42, s * 0.92, 0.16, c, m, f.matte);
    b.rod(c, [-0.15, 0.5, s * 0.25], [-3.1, 0.16, s * 1.15], 0.07, m, 6);
    b.box(c, [-3.15, 0.14, s * 1.17], [0.1, 0.3, 0.4], m);
    b.box(c, [0.28, 0.98, s * 0.62], [0.03, 0.95, 0.9], m, [0, s * 0.42, 0.16]);
  }
  b.box(c, [0.42, 0.9, 0], [0.03, 0.55, 0.5], m, [0, 0, 0.16]);
  b.rod(c, [0, 0.42, -0.92], [0, 0.42, 0.92], 0.07, m, 8);
  b.box(c, [-0.35, 0.82, 0], [0.9, 0.24, 0.26], m);
  b.rod(c, [-0.8, 0.95, 0], [3.0, 1.04, 0], 0.058, m, 10);
  b.cyl(c, [3.1, 1.045, 0], 0.1, 0.34, 'x', m, 12);
  b.box(0x1b1b18, [3.1, 1.045, 0], [0.08, 0.06, 0.21], f.blackIron);
  for (let i = 0; i < 7; i++) b.cyl(0x9a7b3c, [-2.2 + (i % 4) * 0.16, 0.07, 1.7 + Math.floor(i / 4) * 0.2], 0.05, 0.6, 'z', f.metal, 8);
  b.box(0x6b5b38, [-2.4, 0.16, -1.8], [0.9, 0.3, 0.4], f.boards);
  const man = (x, z, turn, o) => b.stamp([x, 0, z], turn + PI / 2, () => soldier(kit, b, { side: 'de', ...o }));
  man(-0.7, -0.5, 0, { pose: 'kneel', weapon: 'none' });
  man(-1.3, 0.55, 0, { pose: 'kneel', weapon: 'none' });
  man(-2.6, 0.5, -0.2, { pose: 'carry', weapon: 'none' });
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
    b.stamp([0, 1.65, 0], [0, 0, 0.3], () => {
      b.box(c, [-0.4, 0, 0], [1.5, 0.3, 0.32], m);
      b.box(c, [-1.15, 0.05, 0], [0.35, 0.4, 0.4], m);
      b.rod(c, [0.2, 0.05, 0], [2.3, 0.05, 0], 0.1, m, 12);
      b.rod(c, [2.2, 0.05, 0], [5.0, 0.05, 0], 0.07, m, 12);
      b.cyl(c, [0.8, 0.28, 0], 0.07, 1.8, 'x', m, 8);
      b.cyl(c, [0.7, -0.2, 0], 0.07, 1.4, 'x', m, 8);
      // White rings: kills
      for (let i = 0; i < 6; i++) b.cyl(0xd9d5c4, [1.7 + i * 0.12, 0.05, 0], 0.105, 0.05, 'x', f.matte, 12);
    });
    for (const s of [-1, 1]) b.box(c, [0.85, 1.6, s * 0.78], [0.03, 1.5, 0.95], m, [0, s * 0.22, 0.22]);
    b.ring(c, [-0.2, 1.4, 0.62], 0.2, 0.02, 'z', m);
    b.box(0x2e2c22, [-0.5, 0.95, 0.62], [0.3, 0.06, 0.3], f.matte);
  });
  const man = (x, z, turn, o) => b.stamp([x, 0, z], turn + PI / 2, () => soldier(kit, b, { side: 'de', ...o }));
  man(-1.2, 1.1, -0.4, { pose: 'kneel', weapon: 'none' });
  man(-2.2, -0.9, 0.4, { pose: 'carry', weapon: 'none' });
  man(-1.6, 2.3, 0.2, { pose: 'point', weapon: 'none', cap: true });
  for (let i = 0; i < 8; i++) b.cyl(0x9a7b3c, [-3.0 + (i % 4) * 0.2, 0.09, -2.4 - Math.floor(i / 4) * 0.25], 0.07, 0.95, 'z', f.metal, 8);
  for (const x of [-3.6, -4.2]) b.box(0x6b5b38, [x, 0.25, 1.2], [0.5, 0.5, 1.1], f.boards, [0, 0.1 * x, 0]);
}

export function howitzer(kit, b) {
  const f = kit.finish, m = olive(kit), c = 0x575b3c;
  for (const s of [-1, 1]) {
    tyre(b, 0, 0.45, s * 0.88, 0.22, c, m, f.matte);
    b.rod(c, [-0.2, 0.5, s * 0.25], [-3.0, 0.14, s * 1.2], 0.08, m, 6);
    b.box(c, [-3.05, 0.14, s * 1.22], [0.1, 0.34, 0.45], m);
    b.box(c, [0.25, 1.05, s * 0.55], [0.03, 0.9, 0.8], m, [0, 0, 0.12]);
  }
  b.rod(c, [0, 0.45, -0.88], [0, 0.45, 0.88], 0.08, m, 8);
  b.stamp([-0.1, 0.95, 0], [0, 0, 0.5], () => {
    b.box(c, [0.2, -0.1, 0], [2.3, 0.14, 0.24], m);
    b.rod(c, [-0.7, 0.08, 0], [1.9, 0.08, 0], 0.085, m, 12);
    b.cyl(c, [0.35, 0.24, 0], 0.07, 1.3, 'x', m, 10);
    b.box(c, [-0.75, 0.06, 0], [0.34, 0.34, 0.34], m);
  });
  const man = (x, z, turn, o) => b.stamp([x, 0, z], turn + PI / 2, () => soldier(kit, b, { side: 'us', ...o }));
  man(-0.8, 0.75, 0, { pose: 'kneel', weapon: 'none' });
  man(-1.9, -0.6, 0.2, { pose: 'carry', weapon: 'none' });
  man(-2.8, 0.2, 0.1, { pose: 'carry', weapon: 'none' });
  man(-2.2, 2.3, 0.1, { pose: 'point', weapon: 'none' });
  for (let i = 0; i < 9; i++) b.cyl(0x9a7b3c, [-2.4 + (i % 5) * 0.2, 0.09, -2.0 - Math.floor(i / 5) * 0.3], 0.07, 0.6, 'z', f.metal, 8);
  for (let i = 0; i < 4; i++) b.box(0x6f5a38, [-3.8, 0.2 + (i % 2) * 0.38, -1.4 + Math.floor(i / 2) * 1.0], [0.55, 0.36, 0.9], f.boards, [0, 0.06 * i, 0]);
}
