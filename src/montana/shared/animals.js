// Horses and range cattle. They face +z and stand at 0, 0, 0.
const TAU = Math.PI * 2;
// A cross section at z, seen along the animal: middle height, half height, half width
const slice = (z, y, ry, rx, n = 12) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [Math.cos(a) * rx, y + Math.sin(a) * ry, z]; });
const skin = (kit, b, color, slices, finish) => b.add(kit.loft(slices.map((s) => slice(...s)), 0xffffff), color, [0, 0, 0], [1, 1, 1], finish);

// A smooth neck, head or muzzle through [y, z, half height, half width] in the middle plane
const tube = (kit, b, color, path, finish, n = 10) => b.add(kit.loft(path.map(([y, z, h, w], i) => {
  const p = path[Math.max(0, i - 1)], q = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ty = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l;
  return Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, u = Math.sin(a) * h; return [Math.cos(a) * w, y + tz * u, z - ty * u]; });
}), 0xffffff), color, [0, 0, 0], [1, 1, 1], finish);
// A leg from level slices [y, z, half width, half depth]. Below sock metres it takes the second color.
const leg = (kit, b, x, slices, color, low, sock, finish) => {
  const ring = ([y, z, w, d]) => Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * TAU; return [x + Math.cos(a) * w, y, z + Math.sin(a) * d]; });
  const upper = slices.filter((p) => p[0] >= sock), lower = slices.filter((p) => p[0] <= sock);
  if (upper.length > 1) b.add(kit.loft(upper.map(ring), 0xffffff), color, [0, 0, 0], [1, 1, 1], finish);
  if (lower.length > 1) b.add(kit.loft(lower.map(ring), 0xffffff), low || color, [0, 0, 0], [1, 1, 1], finish);
};

// "gait" moves the legs of a horse that travels: 'walk' or 'gallop'.
export function horse(kit, b, o = {}) {
  const { satin, matte } = kit.finish, { gait } = o;
  // How the legs follow each other, and the metres that a gallop covers in one round
  const beat = gait === 'gallop' ? [0, 0.14, 0.52, 0.64] : [0, 0.5, 0.75, 0.25], long = gait === 'gallop' ? { stride: 4.6, angle: 0.72 } : { angle: 0.4 };
  const step = (joint, at, start, wish, draw) => (gait ? b.move({ does: 'step', joint, at, start, ...wish }, draw) : draw());
  const { coat = 0x6b3f22, mane = 0x20160f, socks = 0, blaze = 0, saddle = true, blanket = 0x9c2f26, graze = false, harness = false } = o;
  skin(kit, b, coat, [[-0.8, 1.2, 0.004, 0.004], [-0.785, 1.2, 0.09, 0.08], [-0.72, 1.18, 0.23, 0.2], [-0.5, 1.17, 0.3, 0.28], [-0.1, 1.1, 0.3, 0.29], [0.3, 1.12, 0.31, 0.27], [0.56, 1.17, 0.29, 0.22], [0.68, 1.22, 0.16, 0.12], [0.73, 1.24, 0.004, 0.004]], satin);
  // Neck and head, up or grazing. They nod a little.
  const neck = graze ? [[0.52, 1.2], [0.8, 0.93], [1.06, 0.6]] : [[0.5, 1.28], [0.76, 1.56], [0.95, 1.84]];
  const ends = graze ? [1.27, 0.17] : [1.36, 1.6];
  const [hz, hy] = neck[2];
  b.move({ does: 'sway', at: [0, 1.22, 0.5], axis: 'x', angle: graze ? 0.045 : 0.06, seconds: 4.2, start: coat * 0.013 }, () => {
  tube(kit, b, coat, graze ? [[1.2, 0.36, 0.25, 0.16], [1.1, 0.6, 0.23, 0.14], [0.92, 0.82, 0.17, 0.105], [0.7, 1.0, 0.135, 0.085], [0.54, 1.08, 0.12, 0.08], [0.47, 1.1, 0.03, 0.03]]
    : [[1.18, 0.4, 0.22, 0.17], [1.32, 0.56, 0.24, 0.145], [1.52, 0.73, 0.175, 0.105], [1.72, 0.86, 0.135, 0.085], [1.87, 0.94, 0.12, 0.08], [1.94, 0.97, 0.03, 0.03]], satin);
  tube(kit, b, coat, graze ? [[0.68, 1.0, 0.04, 0.03], [0.62, 1.04, 0.11, 0.08], [0.5, 1.1, 0.135, 0.09], [0.36, 1.17, 0.1, 0.07], [0.24, 1.23, 0.075, 0.058], [0.15, 1.27, 0.072, 0.06], [0.11, 1.28, 0.02, 0.02]]
    : [[1.94, 0.88, 0.04, 0.03], [1.91, 0.94, 0.11, 0.08], [1.84, 1.04, 0.135, 0.09], [1.74, 1.17, 0.1, 0.07], [1.65, 1.29, 0.075, 0.058], [1.59, 1.37, 0.072, 0.06], [1.56, 1.4, 0.02, 0.02]], satin);
  if (blaze) b.rod(blaze, graze ? [0, 0.52, 1.215] : [0, 1.905, 1.115], graze ? [0, 0.22, 1.29] : [0, 1.69, 1.355], 0.027, satin, 5);
  for (const s of [-1, 1]) {
    b.stone(coat, [s * 0.055, hy + 0.17, hz - 0.03], [0.026, 0.07, 0.03], satin);
    b.stone(0x120d0a, [s * 0.085, hy + 0.01, hz + 0.09], [0.012, 0.018, 0.018], satin);
  }
  for (let i = 0; i < 7; i++) {
    const t = i / 6, z = neck[0][0] + (neck[2][0] - neck[0][0]) * t, y = neck[0][1] + (neck[2][1] - neck[0][1]) * t;
    b.stone(mane, [0.025, y + 0.12, z - 0.07], [0.045, 0.11, 0.08], matte);
  }
  });
  b.move({ does: 'sway', at: [0, 1.3, -0.78], axis: 'z', angle: 0.22, seconds: 2.6, start: coat * 0.029 }, () => b.pipe(mane, [[0, 1.33, -0.76], [0, 1.2, -0.92], [0, 0.8, -0.95], [0.02, 0.5, -0.9]], 0.05, matte));
  // Legs, standing or walking
  for (const s of [-1, 1])
    for (const [z, back] of [[0.5, 0], [-0.55, 1]]) {
      const swing = (gait ? 0 : o.step ?? 0) * (s * (back ? -1 : 1)) * 0.2;
      const x = s * 0.15, foot = [x, 0.09, z + swing * (swing > 0 ? 1 : 1.5)], k = z + swing * 0.7 + (back ? -0.08 : 0.02), f = foot[2];
      const at = (t) => k + (f - k) * t;
      const slices = back
        ? [[1.28, z + 0.02, 0.04, 0.1], [1.16, z + 0.02, 0.13, 0.22], [0.98, z + 0.02, 0.115, 0.18], [0.78, (z + k) / 2, 0.075, 0.105], [0.62, k + 0.01, 0.055, 0.078], [0.54, k, 0.052, 0.072], [0.42, at(0.28), 0.038, 0.048], [0.22, at(0.72), 0.036, 0.043], [0.14, at(0.9), 0.047, 0.056], [0.07, f + 0.015, 0.045, 0.055]]
        : [[1.24, z, 0.03, 0.07], [1.1, z, 0.1, 0.15], [0.94, z, 0.085, 0.115], [0.7, (z + 2 * k) / 3, 0.057, 0.068], [0.57, k + 0.01, 0.055, 0.064], [0.5, k, 0.047, 0.055], [0.42, at(0.2), 0.036, 0.044], [0.22, at(0.7), 0.034, 0.041], [0.14, at(0.9), 0.046, 0.055], [0.07, f + 0.015, 0.045, 0.055]];
      const hoof = () => b.cyl(0x2a211b, [foot[0], 0.05, foot[2] + 0.02], 0.068, 0.1, 'y', satin, 8, 0.05);
      if (!gait) { leg(kit, b, x, slices, coat, socks, 0.42, satin); hoof(); continue; }
      const start = beat[back * 2 + (s > 0 ? 0 : 1)], bend = back ? 0.54 : 0.5;
      step('hip', [x, 1.12, z], start, long, () => {
        leg(kit, b, x, slices.filter((p) => p[0] >= bend), coat, 0, 0, satin);
        step('knee', [x, bend, k], start, { angle: gait === 'gallop' ? 0.75 : 0.5 }, () => { leg(kit, b, x, slices.filter((p) => p[0] <= bend), coat, socks, 0.42, satin); hoof(); });
      });
    }
  if (saddle) {
    const patch = (z, r) => slice(z, 1.12, 0.315 + r, 0.3 + r).filter((p) => p[1] > 1.0);
    b.add(kit.loft([patch(-0.34, 0.012), patch(0.22, 0.012)], 0xffffff), blanket, [0, 0, 0], [1, 1, 1], matte);
    b.ball(0x5b361d, [0, 1.45, -0.04], [0.19, 0.07, 0.25], satin);
    b.ball(0x4d2d18, [0, 1.52, -0.25], [0.15, 0.08, 0.05], satin);
    b.cyl(0x4d2d18, [0, 1.55, 0.17], 0.03, 0.13, 'y', satin, 7);
    for (const s of [-1, 1]) {
      b.box(0x4d2d18, [s * 0.305, 1.15, 0.03], [0.02, 0.48, 0.2], satin, [0, 0, s * 0.08]);
      b.ring(0x6b5a45, [s * 0.36, 0.82, 0.07], 0.075, 0.016, 'z', satin);
      b.rod(0x3a2414, [s * 0.07, ends[1] + 0.05, ends[0] - 0.08], [s * 0.08, 1.52, 0.24], 0.009, satin, 4);
    }
    b.ring(0x3a2414, [0, (ends[1] + hy) / 2, (ends[0] + hz) / 2], 0.09, 0.012, 'z', satin);
  }
  if (harness) {
    b.ring(0x2d1d12, [0, 1.3, 0.55], 0.27, 0.045, 'z', satin);
    for (const s of [-1, 1]) {
      b.rod(0x2d1d12, [s * 0.28, 1.22, 0.55], [s * 0.3, 1.05, -0.95], 0.016, satin, 4);
      b.box(0x1f150e, [s * 0.1, hy + 0.01, hz + 0.1], [0.01, 0.09, 0.09], satin);
    }
    b.ring(0x2d1d12, [0, 1.13, 0.05], 0.315, 0.018, 'z', satin);
  }
}

// Hereford and longhorn crosses. White face, wide horns.
export function steer(kit, b, { coat = 0x7c3f22, face = 0xe9dfcd, graze = false, horns = 0.42, lying = false } = {}) {
  const { matte } = kit.finish, low = lying ? -0.52 : 0;
  const s = (z, y, ry, rx) => [z, y + low, ry, rx, 10];
  skin(kit, b, coat, [s(-0.9, 1.08, 0.004, 0.004), s(-0.87, 1.07, 0.12, 0.09), s(-0.82, 1.03, 0.25, 0.2), s(-0.5, 0.99, 0.33, 0.29), s(0, 0.93, 0.35, 0.33), s(0.45, 0.98, 0.35, 0.28), s(0.75, 1.05, 0.25, 0.18), s(0.9, 1.08, 0.004, 0.004)], matte);
  const y = graze ? 0.42 : 1.2 + low, z = graze ? 1.18 : 1.16;
  // One that grazes nods as it tears the grass, and looks up at a train. The others look about.
  const neck = [0, 1.08 + low, 0.62];
  const alive = (draw) => (graze
    ? b.move({ does: 'pose', at: neck, axis: 'x', angle: -0.98, seconds: 1.1, when: 'train', reach: 42 }, () => b.move({ does: 'sway', at: neck, axis: 'x', angle: 0.11, seconds: 2.9 }, draw))
    : b.move({ does: 'sway', at: neck, axis: 'y', angle: 0.4, seconds: 9 }, draw));
  alive(() => {
  b.rod(coat, [0, 1.08 + low, 0.62], [0, y + 0.06, z - 0.08], 0.165, matte, 9);
  tube(kit, b, face, graze ? [[y + 0.24, z - 0.12, 0.04, 0.05], [y + 0.19, z - 0.07, 0.13, 0.115], [y + 0.04, z, 0.135, 0.115], [y - 0.12, z + 0.08, 0.1, 0.085], [y - 0.22, z + 0.13, 0.085, 0.08], [y - 0.27, z + 0.15, 0.03, 0.03]]
    : [[y + 0.1, z - 0.17, 0.04, 0.05], [y + 0.08, z - 0.1, 0.13, 0.115], [y, z + 0.03, 0.135, 0.115], [y - 0.08, z + 0.17, 0.1, 0.085], [y - 0.13, z + 0.27, 0.085, 0.08], [y - 0.15, z + 0.31, 0.03, 0.03]], matte);
  b.stone(0xa87a68, graze ? [0, y - 0.26, z + 0.16] : [0, y - 0.13, z + 0.32], [0.065, 0.05, 0.03], matte);
  for (const k of [-1, 1]) b.stone(0x1a1310, graze ? [k * 0.105, y + 0.06, z + 0.06] : [k * 0.105, y + 0.05, z + 0.09], [0.014, 0.02, 0.022], matte);
  if (!graze) b.stone(face, [0, 0.86 + low, 0.86], [0.09, 0.2, 0.1], matte);
  for (const k of [-1, 1]) {
    b.stone(coat, [k * 0.17, y + 0.03, z - 0.06], [0.09, 0.03, 0.045], matte);
    b.pipe(0xd9cba9, [[k * 0.08, y + 0.1, z - 0.02], [k * horns * 0.62, y + 0.12, z], [k * horns, y + 0.27, z + 0.04]], 0.024, matte);
  }
  });
  for (const k of [-1, 1]) {
    if (!lying)
      for (const [lz, w] of [[0.5, 0.07], [-0.62, 0.08]]) {
        const j = lz + (lz > 0 ? 0.02 : -0.07);
        leg(kit, b, k * 0.17, [[1.02, lz, 0.05, 0.09], [0.86, lz, w * 1.5, w * 2.3], [0.7, lz, w * 1.15, w * 1.5], [0.52, j, 0.058, 0.072], [0.36, j, 0.047, 0.055], [0.2, (j + lz) / 2, 0.042, 0.048], [0.1, lz, 0.052, 0.06], [0.05, lz + 0.01, 0.058, 0.07]], coat, face, 0.36, matte);
        b.cyl(0x2f2721, [k * 0.17, 0.03, lz + 0.015], 0.07, 0.07, 'y', matte, 7, 0.058);
      }
    else b.rod(coat, [k * 0.3, 0.12, 0.6], [k * 0.2, 0.07, 0.95], 0.06, matte, 6);
  }
  b.move({ does: 'sway', at: [0, 1.16 + low, -0.86], axis: 'z', angle: 0.4, seconds: 1.9 }, () => {
    b.pipe(coat, [[0, 1.16 + low, -0.86], [0, 0.95 + low, -0.95], [0.02, 0.5 + low * 0.4, -0.93]], 0.02, matte);
    b.stone(0x3a2015, [0.02, 0.45 + low * 0.4, -0.93], [0.045, 0.09, 0.045], matte);
  });
}

// Pronghorn: tan and white, black horns, always ready to run
export function pronghorn(kit, b, { graze = false } = {}) {
  const { matte } = kit.finish, tan = 0xb0804a, white = 0xf0e8d8;
  skin(kit, b, tan, [[-0.56, 0.82, 0.004, 0.004], [-0.54, 0.82, 0.1, 0.08], [-0.42, 0.8, 0.19, 0.15], [0, 0.78, 0.2, 0.17], [0.36, 0.82, 0.2, 0.14], [0.52, 0.86, 0.004, 0.004]], matte);
  b.ball(white, [0, 0.7, 0], [0.165, 0.15, 0.36], matte);
  b.ball(white, [0, 0.86, -0.5], [0.1, 0.12, 0.07], matte);
  const [y, z] = graze ? [0.25, 0.86] : [1.28, 0.62], neck = [0, 0.9, 0.36];
  const alive = (draw) => (graze
    ? b.move({ does: 'pose', at: neck, axis: 'x', angle: -1.5, seconds: 0.45, when: 'train', reach: 60 }, () => b.move({ does: 'sway', at: neck, axis: 'x', angle: 0.1, seconds: 2.3 }, draw))
    : b.move({ does: 'sway', at: neck, axis: 'y', angle: 0.5, seconds: 7 }, draw));
  alive(() => {
  b.rod(tan, [0, 0.9, 0.36], [0, y, z], 0.075, matte, 7);
  b.stone(white, [0, (0.9 + y) / 2, (0.4 + z) / 2 + 0.05], [0.05, 0.08, 0.05], matte);
  b.ball(tan, [0, y, z + 0.05], [0.07, 0.08, 0.11], matte);
  b.ball(white, [0, y - 0.04, z + 0.16], [0.045, 0.045, 0.08], matte);
  for (const s of [-1, 1]) b.pipe(0x1f1a17, [[s * 0.045, y + 0.06, z + 0.03], [s * 0.08, y + 0.22, z + 0.03], [s * 0.05, y + 0.32, z - 0.03]], 0.016, matte);
  });
  for (const s of [-1, 1]) {
    for (const q of [0.3, -0.4]) b.rod(tan, [s * 0.09, 0.72, q], [s * 0.1, 0, q + 0.02], 0.026, matte, 5);
  }
}

export function dog(kit, b, { coat = 0x8a6a42 } = {}) {
  const { matte } = kit.finish;
  skin(kit, b, coat, [[-0.32, 0.42, 0.03, 0.03, 8], [-0.25, 0.4, 0.1, 0.08, 8], [0.1, 0.39, 0.11, 0.09, 8], [0.28, 0.43, 0.1, 0.07, 8], [0.36, 0.5, 0.05, 0.04, 8]], matte);
  b.ball(coat, [0, 0.58, 0.4], [0.07, 0.07, 0.09], matte);
  b.rod(coat, [0, 0.45, 0.3], [0, 0.56, 0.38], 0.055, matte, 6);
  b.stone(0x1d1511, [0, 0.56, 0.52], [0.03, 0.025, 0.05], matte);
  for (const s of [-1, 1]) {
    b.stone(0x4a3522, [s * 0.05, 0.64, 0.37], [0.02, 0.05, 0.03], matte);
    for (const z of [-0.22, 0.24]) b.rod(coat, [s * 0.055, 0.36, z], [s * 0.055, 0.0, z + 0.02], 0.022, matte, 5);
  }
  b.pipe(coat, [[0, 0.45, -0.3], [0, 0.55, -0.42], [0, 0.68, -0.44]], 0.018, matte);
}
