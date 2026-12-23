// Painted figures of 1905: cowboys, townsmen and women in long dresses. They face +z and stand at 0, 0, 0.
const TAU = Math.PI * 2;
export const oval = (y, rx, rz, cx = 0, cz = 0, n = 14, wave = 0, folds = 7) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU, k = 1 + wave * Math.cos(a * folds);
    return [cx + Math.cos(a) * rx * k, y, cz + Math.sin(a) * rz * k];
  });

function limb(b, color, points, radius, finish, end = radius * 0.8) {
  for (let i = 0; i < points.length - 1; i++) {
    const r = i === points.length - 2 ? end : radius;
    b.rod(color, points[i], points[i + 1], r, finish, 7);
    b.stone(color, points[i + 1], [r * 1.06, r * 1.06, r * 1.06], finish);
  }
}

export function stetson(kit, b, y, color, band = 0x2d2119, z = 0, size = 1) {
  const f = kit.finish.matte, n = 16;
  const brim = (r1, r2, lift) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a);
    return [c * r1 * size, y + lift * c * c - 0.018 * s * s, z + s * r2 * size];
  });
  b.add(kit.loft([brim(0.1, 0.115, 0), brim(0.17, 0.2, 0.012), brim(0.215, 0.255, 0.062), brim(0.205, 0.245, 0.075), brim(0.1, 0.115, 0.02)], 0xffffff), color, [0, 0, 0], [1, 1, 1], f);
  const c = (h, rx, rz) => oval(y + h, rx * size, rz * size, 0, z, n);
  b.add(kit.loft([c(0, 0.106, 0.122), c(0.07, 0.102, 0.118), c(0.125, 0.09, 0.112), c(0.145, 0.07, 0.095), c(0.118, 0.028, 0.07), c(0.115, 0.004, 0.02)], 0xffffff), color, [0, 0, 0], [1, 1, 1], f);
  b.add(kit.loft([c(0.012, 0.109, 0.125), c(0.04, 0.107, 0.123)], 0xffffff), band, [0, 0, 0], [1, 1, 1], kit.finish.satin);
}

function head(kit, b, y, { skin, hair, moustache, beard }) {
  const m = kit.finish.matte;
  b.cyl(skin, [0, y - 0.14, 0], 0.05, 0.12, 'y', m, 8);
  b.ball(skin, [0, y, 0.004], [0.087, 0.118, 0.1], m);
  b.stone(skin, [0, y - 0.012, 0.102], [0.014, 0.022, 0.018], m);
  b.ball(hair, [0, y + 0.018, -0.022], [0.093, 0.112, 0.094], m);
  for (const s of [-1, 1]) b.stone(0x2a1d16, [s * 0.034, y + 0.016, 0.096], [0.009, 0.007, 0.006], m);
  if (moustache) b.box(moustache, [0, y - 0.043, 0.098], [0.075, 0.018, 0.02], m);
  if (beard) b.ball(beard, [0, y - 0.07, 0.05], [0.07, 0.075, 0.06], m);
}

const ARMS = {
  stand: [[0.265, 0.2, -0.03], [0.245, -0.03, 0.06]],
  belt: [[0.34, 0.2, -0.05], [0.18, 0.04, 0.115]],
  hip: [[0.38, 0.22, -0.06], [0.19, 0.08, 0.03]],
  hold: [[0.24, 0.2, 0.02], [0.11, 0.2, 0.25]],
  drink: [[0.29, 0.24, 0.1], [0.13, 0.48, 0.2]],
  up: [[0.36, 0.62, 0.02], [0.3, 0.9, 0.04]],
  point: [[0.33, 0.42, 0.2], [0.36, 0.5, 0.46]],
  rest: [[0.3, 0.26, 0.12], [0.26, 0.24, 0.36]],
};

export function cowboy(kit, b, o = {}) {
  const { matte, satin } = kit.finish;
  const {
    shirt = 0x5d6f86, vest = 0x4a3524, trousers = 0x46506a, hat = 0x8a6a45, skin = 0xb98563, boots = 0x3d2a1c, chaps = 0, bandana = 0x9c2f26,
    hair = 0x3a281b, moustache = 0, beard = 0, legs = 'stand', left = 'stand', right = 'stand', star = false, coat = 0, gun = true, apron = 0, cap = 0, bowler = 0,
  } = o;
  const H = legs === 'stand' || legs === 'cross' ? 0.92 : 0;
  // Legs
  for (const s of [-1, 1]) {
    const pose = {
      stand: [[s * 0.085, H, 0], [s * 0.11, 0.5, 0.03], [s * 0.125, 0.09, -0.01]],
      cross: s < 0 ? [[-0.085, H, 0], [-0.1, 0.5, 0.02], [-0.09, 0.09, 0]] : [[0.085, H, 0], [0.09, 0.52, 0.11], [-0.03, 0.12, 0.15]],
      sit: [[s * 0.09, 0.03, 0], [s * 0.13, 0.05, 0.42], [s * 0.14, -0.38, 0.46]],
      ride: [[s * 0.1, 0.02, 0], [s * 0.34, -0.2, 0.3], [s * 0.38, -0.66, 0.16]],
    }[legs];
    limb(b, trousers, pose, 0.075, matte, 0.055);
    if (chaps) {
      limb(b, chaps, pose.map((p, i) => [p[0] + s * 0.012, p[1] + (i === 2 ? 0.06 : 0), p[2] + 0.012]), 0.09, matte, 0.088);
    }
    const [x, y, z] = pose[2];
    b.cyl(boots, [x, y + 0.12, z], 0.058, 0.26, 'y', satin, 8, 0.066);
    b.box(boots, [x, y - 0.035, z + 0.055], [0.085, 0.085, 0.25], satin);
    b.box(boots, [x, y - 0.07, z - 0.04], [0.075, 0.05, 0.06], satin);
  }
  // Body
  const c = (h, rx, rz, z = 0) => oval(H + h, rx, rz, 0, z);
  b.add(kit.loft([c(-0.06, 0.15, 0.11), c(0.06, 0.155, 0.112), c(0.24, 0.18, 0.12), c(0.42, 0.2, 0.12), c(0.5, 0.17, 0.095), c(0.56, 0.065, 0.06)], 0xffffff), shirt, [0, 0, 0], [1, 1, 1], matte);
  const over = coat || vest;
  if (over) {
    const low = coat ? -0.3 * (legs === 'ride' ? 0.4 : 1) : 0.0;
    b.add(kit.loft([c(low, 0.185, 0.14, -0.012), c(0.05, 0.168, 0.124, -0.01), c(0.26, 0.193, 0.132, -0.01), c(0.43, 0.21, 0.13, -0.008), c(0.515, 0.165, 0.098, -0.012)], 0xffffff), over, [0, 0, 0], [1, 1, 1], matte);
    b.box(shirt, [0, H + 0.3, 0.118], [0.09, 0.36, 0.03], matte);
  }
  if (apron) {
    b.box(apron, [0, H - 0.12, 0.128], [0.3, 0.62, 0.02], matte);
    b.box(apron, [0, H + 0.29, 0.135], [0.2, 0.28, 0.02], matte);
  }
  b.cyl(0x3a2516, [0, H + 0.025, 0], 0.163, 0.045, 'y', satin, 14);
  b.box(0xc9a24e, [0, H + 0.025, 0.125], [0.05, 0.04, 0.09], satin);
  if (gun) {
    b.box(0x5a3820, [-0.185, H - 0.09, 0.02], [0.045, 0.2, 0.09], satin, [0.12, 0, -0.06]);
    b.box(0x8b6a43, [-0.2, H + 0.035, -0.01], [0.03, 0.08, 0.045], satin, [0.5, 0, 0]);
  }
  if (star) for (const t of [0, 0.7]) b.box(0xe2c064, [0.09, H + 0.36, 0.135], [0.055, 0.055, 0.012], satin, [0, 0, t]);
  if (bandana) {
    b.cyl(bandana, [0, H + 0.545, 0.005], 0.082, 0.05, 'y', matte, 10, 0.062);
    b.stone(bandana, [0, H + 0.49, 0.1], [0.055, 0.06, 0.025], matte);
  }
  // Arms
  for (const [s, pose] of [[1, left], [-1, right]]) {
    const at = [[s * 0.195, H + 0.45, 0], ...ARMS[pose].map(([x, y, z]) => [s * x, H + y, z])];
    limb(b, coat || shirt, at, 0.052, matte, 0.043);
    b.ball(coat || shirt, [s * 0.18, H + 0.45, 0], [0.068, 0.072, 0.07], matte);
    const [x, y, z] = at[2];
    b.ball(skin, [x, y - 0.02, z + 0.015], [0.036, 0.05, 0.042], matte);
    if (pose === 'drink') b.cyl(0xd8a24a, [x - s * 0.01, y + 0.03, z + 0.06], 0.036, 0.11, 'y', satin, 9);
  }
  head(kit, b, H + 0.7, { skin, hair, moustache, beard });
  if (cap) {
    b.cyl(cap, [0, H + 0.785, 0], 0.105, 0.08, 'y', matte, 14, 0.115);
    b.box(0x1c1b1a, [0, H + 0.752, 0.125], [0.14, 0.012, 0.09], satin, [0.2, 0, 0]);
  } else if (bowler) {
    b.cyl(bowler, [0, H + 0.768, 0], 0.15, 0.015, 'y', matte, 16);
    b.ball(bowler, [0, H + 0.785, 0], [0.106, 0.11, 0.12], matte);
  } else if (hat) stetson(kit, b, H + 0.765, hat);
}

export function lady(kit, b, o = {}) {
  const { matte, satin } = kit.finish;
  const {
    dress = 0x8c2f39, trim = 0xe9d9b8, skin = 0xd9a988, hair = 0x5a3420, hat = 0, plume = 0xf0e6d2, parasol = 0, bonnet = 0, feather = 0,
    left = 'clasp', right = 'clasp', off = false, apron = 0, flounce = true, height = 1, seated = false, shawl = 0,
  } = o;
  b.stamp([0, 0, 0], [0, 0, 0], height, () => {
    const W = seated ? 0.6 : 1.02, e = [0, 0, 0], one = [1, 1, 1], n = 28;
    // A long skirt with folds and a bustle at the back
    if (seated) {
      b.add(kit.loft([oval(0.02, 0.27, 0.2, 0, 0.42, n, 0.05), oval(0.3, 0.24, 0.18, 0, 0.4, n, 0.04), oval(0.52, 0.22, 0.3, 0, 0.22, n, 0.02), oval(0.63, 0.17, 0.26, 0, 0.12, n), oval(0.68, 0.122, 0.11, 0, 0, n)], 0xffffff), dress, e, one, satin);
      b.add(kit.loft([oval(0.015, 0.285, 0.215, 0, 0.42, n, 0.08), oval(0.1, 0.268, 0.198, 0, 0.415, n, 0.05)], 0xffffff), trim, e, one, matte);
    } else {
      b.add(kit.loft([oval(0.015, 0.4, 0.43, 0, -0.07, n, 0.06), oval(0.25, 0.34, 0.375, 0, -0.06, n, 0.05), oval(0.55, 0.255, 0.3, 0, -0.055, n, 0.035), oval(0.82, 0.19, 0.24, 0, -0.06, n, 0.02), oval(0.95, 0.15, 0.17, 0, -0.03, n), oval(1.03, 0.118, 0.105, 0, 0, n)], 0xffffff), dress, e, one, satin);
      b.add(kit.loft([oval(0.012, 0.415, 0.445, 0, -0.07, n, 0.065), oval(0.1, 0.388, 0.418, 0, -0.068, n, 0.055)], 0xffffff), trim, e, one, matte);
      if (flounce) b.add(kit.loft([oval(0.31, 0.34, 0.375, 0, -0.06, n, 0.055), oval(0.37, 0.312, 0.35, 0, -0.06, n, 0.045)], 0xffffff), trim, e, one, matte);
      b.ball(dress, [0, 0.83, -0.17], [0.15, 0.17, 0.13], satin);
      for (const s of [-1, 1]) b.stone(trim, [s * 0.05, 0.97, -0.17], [0.055, 0.04, 0.035], matte, [0, 0, s * 0.4]);
    }
    const c = (h, rx, rz, z = 0) => oval(W + h, rx, rz, 0, z);
    b.add(kit.loft([c(-0.02, 0.122, 0.105), c(0.08, 0.128, 0.105), c(0.2, 0.162, 0.135, 0.02), c(0.3, 0.165, 0.12, 0.012), c(0.37, off ? 0.15 : 0.14, 0.085)], 0xffffff), dress, e, one, satin);
    b.add(kit.loft([c(0.36, 0.153, 0.09), c(0.4, off ? 0.13 : 0.1, 0.075), c(0.45, 0.05, 0.05)], 0xffffff), off ? skin : trim, e, one, matte);
    if (off) b.add(kit.loft([c(0.315, 0.185, 0.125, 0.01), c(0.36, 0.178, 0.11, 0.004)], 0xffffff), trim, e, one, matte);
    b.cyl(trim, [0, W + 0.005, 0], 0.126, 0.04, 'y', satin, 14);
    if (apron) {
      b.box(apron, [0, W - 0.32, seated ? 0.3 : 0.24], [0.3, 0.6, 0.02], matte, [-0.2, 0, 0]);
      b.box(apron, [0, W + 0.18, 0.14], [0.17, 0.22, 0.02], matte);
    }
    if (shawl) b.add(kit.loft([c(0.1, 0.27, 0.16, -0.03), c(0.28, 0.225, 0.14, -0.015), c(0.4, 0.13, 0.095, -0.01)], 0xffffff), shawl, e, one, matte);
    const reach = {
      clasp: [[0.225, 0.13, 0.05], [0.04, 0.08, 0.19]],
      hip: [[0.32, 0.17, -0.03], [0.14, 0.03, 0.06]],
      down: [[0.225, 0.13, -0.02], [0.24, -0.1, 0.07]],
      parasol: [[0.23, 0.12, 0.1], [0.12, 0.24, 0.2]],
      wave: [[0.31, 0.33, 0.08], [0.31, 0.58, 0.12]],
      fan: [[0.25, 0.14, 0.08], [0.1, 0.33, 0.2]],
      basket: [[0.22, 0.12, 0.02], [0.2, 0.08, 0.2]],
    };
    for (const [s, pose] of [[1, left], [-1, right]]) {
      const [el, ha] = reach[pose].map(([x, y, z]) => [s * x, W + y, z]);
      b.ball(off ? trim : dress, [s * 0.17, W + 0.325, 0], [0.075, 0.08, 0.075], satin);
      limb(b, off ? skin : dress, [[s * 0.17, W + 0.31, 0], el, ha], 0.042, off ? matte : satin, 0.032);
      b.ball(skin, [ha[0], ha[1] - 0.01, ha[2] + 0.015], [0.027, 0.036, 0.034], matte);
      if (pose === 'fan') b.cyl(plume, [ha[0] - s * 0.02, ha[1] + 0.08, ha[2] + 0.03], 0.1, 0.012, 'z', matte, 12);
      if (pose === 'basket') {
        b.cyl(0xa27c4a, [ha[0], ha[1] - 0.19, ha[2]], 0.1, 0.13, 'y', matte, 10, 0.13);
        b.ring(0xa27c4a, [ha[0], ha[1] - 0.11, ha[2]], 0.1, 0.012, 'z', matte);
        for (const [i, k] of [0xb33a2c, 0xc98a2e, 0x7f8f3e].entries()) b.stone(k, [ha[0] + (i - 1) * 0.06, ha[1] - 0.1, ha[2] + (i % 2) * 0.03], [0.042, 0.04, 0.042], matte);
      }
      if (pose === 'parasol' && parasol) {
        const top = [ha[0] + s * 0.1, ha[1] + 0.82, ha[2] - 0.16];
        b.rod(0x5c4026, [ha[0] - s * 0.02, ha[1] - 0.12, ha[2] + 0.03], [top[0], top[1] + 0.05, top[2]], 0.011, satin, 6);
        const p = (h, r, w = 0) => oval(top[1] + h, r, r, top[0], top[2], 24, w, 12);
        b.add(kit.loft([p(-0.24, 0.52, 0.03), p(-0.16, 0.45), p(-0.06, 0.28), p(0, 0.02)], 0xffffff), parasol, e, one, matte);
        b.add(kit.loft([p(-0.285, 0.53, 0.05), p(-0.235, 0.525, 0.03)], 0xffffff), trim, e, one, matte);
      }
    }
    const Y = W + 0.545;
    head(kit, b, Y, { skin, hair });
    b.ball(hair, [0, Y + 0.075, -0.035], [0.1, 0.075, 0.1], matte);
    b.stone(hair, [0, Y + 0.11, -0.07], [0.055, 0.05, 0.05], matte);
    b.stone(0xb5564c, [0, Y - 0.05, 0.093], [0.02, 0.008, 0.01], matte);
    if (hat) {
      b.cyl(hat, [0, Y + 0.115, 0], 0.235, 0.016, 'y', matte, 20, 0.225);
      b.cyl(hat, [0, Y + 0.16, -0.01], 0.115, 0.09, 'y', matte, 14, 0.1);
      b.cyl(trim, [0, Y + 0.135, -0.01], 0.12, 0.035, 'y', satin, 14);
      for (let i = 0; i < 4; i++) b.stone(plume, [0.09 + i * 0.022, Y + 0.17 + i * 0.022, -0.04 - i * 0.035], [0.05, 0.035, 0.05], matte);
      for (let i = 0; i < 3; i++) b.stone([dress, trim, 0xc9727a][i], [-0.1 + i * 0.03, Y + 0.14, 0.08 + i * 0.012], [0.03, 0.025, 0.03], matte);
    }
    if (bonnet) {
      const g = (z, r) => Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; return [Math.cos(a) * r, Y + 0.03 + Math.sin(a) * r * 1.08, z]; });
      b.add(kit.loft([g(0.13, 0.152), g(0.05, 0.132), g(-0.06, 0.125), g(-0.12, 0.06)], 0xffffff), bonnet, e, one, matte);
      b.stone(trim, [0, Y - 0.12, 0.08], [0.05, 0.02, 0.02], matte);
    }
    if (feather) for (let i = 0; i < 3; i++) b.stone(feather, [0.03 + i * 0.03, Y + 0.17 + i * 0.05, -0.05 - i * 0.02], [0.028, 0.065, 0.028], matte, [0, 0, -0.35]);
  });
}

export function child(kit, b, { girl = true, color = 0x6f8fae, hair = 0x8a5a30 } = {}) {
  if (girl) return lady(kit, b, { dress: color, trim: 0xf1ead8, hair, height: 0.68, left: 'down', right: 'wave', flounce: false });
  b.stamp([0, 0, 0], [0, 0, 0], 0.68, () => cowboy(kit, b, { shirt: 0xd9d0bb, vest: 0, trousers: color, hat: 0, cap: 0x5b5044, gun: false, bandana: 0, hair, right: 'up' }));
}
