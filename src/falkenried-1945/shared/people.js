import { leg, runningStep } from './running.js';
import { PI, flash, O } from './shapes.js';

const POSES = {
  stand: { hip: [0, 0.92, 0], chest: [0, 1.34, 0.04], head: [0, 1.62, 0.1], lk: [0.11, 0.5, 0.14], lf: [0.13, 0.07, 0.2], rk: [-0.11, 0.48, -0.06], rf: [-0.15, 0.07, -0.2], re: [-0.312, 1.24, 0.1], rh: [-0.12, 1.4, 0.26], le: [0.18, 1.18, 0.34], lh: [-0.05, 1.41, 0.58], g0: [-0.13, 1.42, 0.04], g1: [-0.07, 1.48, 1.08] },
  kneel: { hip: [0, 0.5, -0.12], chest: [0, 0.93, 0.0], head: [0, 1.21, 0.08], lk: [0.13, 0.56, 0.34], lf: [0.13, 0.07, 0.36], rk: [-0.13, 0.09, 0.02], rf: [-0.15, 0.207, -0.407], re: [-0.297, 0.82, 0.08], rh: [-0.12, 0.99, 0.24], le: [0.15, 0.7, 0.36], lh: [-0.05, 1.0, 0.56], g0: [-0.13, 1.01, 0.02], g1: [-0.07, 1.07, 1.06] },
  prone: { hip: [0, 0.17, -0.55], chest: [0, 0.27, -0.05], head: [0, 0.45, 0.2], lk: [0.17, 0.1, -1.0], lf: [0.21, 0.09, -1.42], rk: [-0.18, 0.1, -1.0], rf: [-0.21, 0.09, -1.4], re: [-0.30, 0.08, 0.12], rh: [-0.1, 0.3, 0.3], le: [0.26, 0.08, 0.3], lh: [-0.02, 0.31, 0.56], g0: [-0.12, 0.33, 0.08], g1: [-0.05, 0.37, 1.14] },
  run: { hip: [0, ...leg.hip], chest: [0, 1.28, 0.16], head: [0, 1.515, 0.285], re: [-0.34, 1.02, 0.02], rh: [-0.2, 1.02, 0.34], le: [0.34, 1.0, 0.22], lh: [0.22, 1.16, 0.46], g0: [-0.42, 0.96, 0.28], g1: [0.5, 1.34, 0.49] },
  point: { hip: [0, 0.92, 0], chest: [0, 1.36, 0], head: [0, 1.612, 0.036], lk: [0.11, 0.49, 0.03], lf: [0.14, 0.07, 0.06], rk: [-0.11, 0.49, 0.03], rf: [-0.14, 0.07, 0.0], re: [-0.3, 1.13, 0.02], rh: [-0.2, 0.98, 0.18], le: [0.32, 1.42, 0.28], lh: [0.387, 1.52, 0.572], g0: null, g1: null },
  carry: { hip: [0, 0.92, 0], chest: [0, 1.36, 0], head: [0, 1.612, 0.036], lk: [0.11, 0.49, 0.03], lf: [0.14, 0.07, 0.08], rk: [-0.11, 0.49, 0.0], rf: [-0.14, 0.07, -0.04], re: [-0.31, 1.12, 0.04], rh: [-0.18, 1.0, 0.24], le: [0.31, 1.12, 0.06], lh: [0.16, 1.22, 0.26], g0: [-0.34, 0.92, 0.2], g1: [0.36, 1.46, 0.24] },
};

const up = (p, h) => [p[0], p[1] + h, p[2]];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const offset = (p, w) => [p[0] + w, p[1], p[2]];

// A sleeve or a leg. Its sections are perpendicular to the bone, so the
// fabric can swell and gather at a knee or fold over the edge of a boot.
function limb(kit, b, c, a, end, rows, sides = 7) {
  kit.sections(b, c, rows.map(([t, r, d = r]) => {
    const [x, y, z] = mix(a, end, t);
    return [y, r, d, x, z];
  }), sides, kit.finish.matte, undefined, rows.length - 1);
}

function uniform(us, officer) {
  return {
    us, officer, skin: officer ? 0xd59874 : us ? 0xd8a17e : 0xd5a684,
    hair: us ? 0x4b372a : 0x60462d, coat: us ? 0x6d6747 : 0x59614f,
    boot: us ? 0x4a2d21 : 0x231f1e, pants: us ? 0x645b43 : 0x4b5049,
    web: us ? 0x9d925e : 0x362a21, helmet: us ? 0x485034 : 0x414941,
  };
}

function head(kit, b, chin, u, look, start) {
  const { us, officer, hair, skin, helmet, coat } = u, f = kit.finish;
  const draw = () => b.stamp(chin, [0.038, us ? -0.084 : 0.086, 0], () => {
    kit.face(b, O, { skin, hair, jaw: us ? 0.14 : 0.045, nose: us ? 0.94 : 1.08, moustache: officer, focused: !officer });
    if (officer) {
      kit.sections(b, coat, [[0.147, 0.099, 0.108], [0.192, 0.129, 0.139, 0, 0.018],
        [0.2, 0.121, 0.132, 0, 0.02], [0.202, 0, 0, 0, 0.02]], 16, f.matte, (p) => { p.y += 0.17 * p.z; });
      kit.sections(b, 0x222522, [[0.137, 0.1, 0.11], [0.171, 0.109, 0.121]], 16);
      b.stamp([0, 0.137, 0.084], [0.17, 0, 0], [1, 0.075, 1], () => b.cyl(0x231f1b, O, 0.082, 0.1, 'y', f.satin, 12));
      b.box(0xd0c9b3, [0, 0.174, 0.124], [0.055, 0.009, 0.012]);
      b.stone(0xb9ae8b, [0, 0.153, 0.118], [0.012, 0.012, 0.01]);
    } else {
      // The short rolled US rim and the flared German skirt dip below the
      // ears at the back and expose the brow at the front.
      const brim = us ? 0.129 : 0.139;
      kit.sections(b, helmet, [[0.113, 0.091, 0.097], [0.115, brim, 0.157],
        [0.125, brim, 0.157], [0.143, 0.118, 0.136], [0.2, 0.106, 0.118],
        [0.237, 0.067, 0.078], [0.246, 0, 0]], 14, f.matte, (p, a, i) => {
        if (i < 4) p.y += (i === 3 ? 0.5 : 1) * ((us ? 0.032 : 0.048) * kit.smooth(0.25, 0.86, Math.cos(a)) - (us ? 0.011 : 0.031));
      });
      if (us) kit.sections(b, 0x6e704a, [[0.152, 0.119, 0.136], [0.171, 0.115, 0.13]], 14);
      for (const s of [-1, 1]) {
        b.rod(0x5b4631, [s * 0.102, 0.121, 0.043], [s * 0.053, 0.012, 0.05], 0.008, f.matte, 4);
        b.stone(0x252a22, [s * 0.114, 0.157, -0.022], [0.006, 0.009, 0.009]);
      }
    }
  });
  if (look) b.move({ does: 'sway', at: chin, axis: 'y', angle: look, seconds: 5.4, start }, draw);
  else draw();
}

// Common to drivers, the tank commander and the troops riding in the back.
// "at" is chest height. A passenger may face in across the bench.
export function crew(kit, b, at, side = 'us', turn = PI / 2, driver = false) {
  const u = uniform(side === 'us'), f = kit.finish;
  b.stamp(at, turn, () => {
    kit.sections(b, u.coat, [[-0.31, 0.153, 0.107], [-0.08, 0.163, 0.115],
      [0.054, 0.209, 0.124], [0.118, 0.167, 0.103], [0.147, 0.065, 0.061]], 10);
    b.cyl(u.skin, [0, 0.171, 0.014], 0.051, 0.144, 'y', f.matte, 8);
    b.cyl(u.coat, [0, 0.143, 0], 0.084, 0.059, 'y', f.matte, 10);
    for (const s of [-1, 1]) {
      b.box(u.web, [0.093 * s, -0.035, 0.107], [0.032, 0.29, 0.016]);
      const a = [0.17 * s, 0.055, 0], elbow = [0.204 * s, -0.122, 0.081];
      const hand = [0.126 * s, driver ? 0.02 : -0.185, driver ? 0.323 : 0.202];
      limb(kit, b, u.coat, a, elbow, [[-0.2, 0.021], [0.09, 0.074], [1.1, 0.052]], 6);
      b.rod(u.coat, elbow, hand, 0.052, f.matte, 6);
      b.stone(u.skin, hand, [0.047, 0.044, 0.058]);
    }
    head(kit, b, [0, 0.188, 0.024], u, driver ? 0.12 : 0, 0.1);
  });
}

function tunic(kit, b, p, u) {
  const { coat, web, us, officer } = u, f = kit.finish;
  const dy = p.chest[1] - p.hip[1], dz = p.chest[2] - p.hip[2];
  b.stamp(p.hip, [Math.atan2(dz, dy), 0, 0], [1, Math.hypot(dy, dz) / 0.43, 1], () => {
    kit.sections(b, coat, [[-0.083, 0.083, 0.04], [-0.083, 0.204, 0.146], [-0.065, 0.204, 0.146], [0.031, 0.191, 0.134],
      [0.12, 0.161, 0.109], [0.183, 0.182, 0.129], [0.226, 0.166, 0.114], [0.387, 0.199, 0.131],
      [0.47, 0.217, 0.106], [0.52, 0.181, 0.093], [0.539, 0.061, 0.061]], 12, f.matte, (pt, a, i) => {
        if (i <= 2) pt.y -= 0.014 * Math.cos(a * 2);
        if (i >= 3 && i <= 7) pt.z += Math.sin(a * 4 + i) * 0.007;
      });
    kit.sections(b, web, [[0.084, 0.177, 0.125], [0.152, 0.173, 0.124]], 12);
    b.box(0xb5a471, [0, 0.12, 0.126], [0.067, 0.048, 0.011], f.satin);
    kit.sections(b, us ? 0x655b3f : 0x354134, [[0.479, 0.098, 0.09], [0.564, 0.084, 0.081],
      [0.564, 0.052, 0.057]], 10, f.matte, (pt, a) => { pt.y -= 0.041 * Math.max(0, Math.cos(a)); });
    const seam = us ? 0x534c35 : 0x3c4437;
    b.box(seam, [0.017, 0.335, 0.119], [0.007, 0.254, 0.016], f.matte, [-0.07, 0, 0]);
    b.box(seam, [0.012, -0.003, 0.133], [0.005, 0.172, 0.023], f.matte, [-0.11, 0, 0]);
    if (officer) {
      // A leather cross-belt, with a bright keeper just below the shoulder.
      b.box(web, [-0.002, 0.332, 0.134], [0.032, 0.458, 0.012], f.matte, [-0.02, 0, -0.597]);
      b.box(0xc8b57b, [0.074, 0.445, 0.143], [0.039, 0.016, 0.009], f.satin, [0, 0, -0.597]);
      b.rod(web, [0.127, 0.52, 0.128], [0.126, 0.528, -0.098], 0.017, f.matte, 5);
    }
    for (const s of [-1, 1]) {
      b.box(us ? 0x857a55 : 0x676f5b, [s * 0.054, 0.479, 0.096], [0.063, 0.085, 0.022], f.matte, [-0.31, 0.21 * s, -s * 0.42]);
      b.box(us ? 0x554934 : 0x353c34, [s * 0.147, 0.511, 0], [0.096, 0.023, 0.049], f.matte, [0, 0, -s * 0.19]);
      b.box(coat, [s * 0.082, 0.342, 0.121], [0.095, 0.116, 0.023], f.matte, [0, s * 0.25, 0]);
      b.box(us ? 0x625e40 : 0x505744, [s * 0.08, 0.387, 0.133], [0.099, 0.039, 0.018], f.matte, [0, s * 0.25, 0]);
      b.box(0xa79d78, [s * 0.08, 0.382, 0.146], [0.016, 0.016, 0.008], f.satin);
      if (officer) {
        b.box(0xb3a67a, [s * 0.153, 0.522, 0], [0.078, 0.009, 0.04], f.satin, [0, 0, -s * 0.19]);
        b.box(0x394231, [s * 0.15, 0.529, 0], [0.072, 0.008, 0.021], f.matte, [0, 0, -s * 0.19]);
      }
      if (!officer) {
        b.box(web, [s * 0.133, 0.315, 0.101], [0.036, 0.363, 0.022], f.matte, [0, 0, -s * 0.067]);
        b.box(web, [s * 0.135, 0.49, 0.053], [0.037, 0.042, 0.128], f.matte, [0.29, 0, 0]);
        b.box(0xb7aa86, [s * 0.134, 0.327, 0.117], [0.04, 0.021, 0.012]);
      }
      for (const k of [0, 1]) {
        b.stamp([s * (0.079 + k * 0.062), 0.11, 0.136 - k * 0.038], s * (0.22 + k * 0.4), () => {
          b.box(web, O, [0.061, 0.099, 0.055]);
          b.box(us ? 0x887d52 : 0x443329, [0, 0.031, 0.015], [0.064, 0.037, 0.046]);
        });
      }
    }
    for (let i = 0; i < 4; i++) b.stone(0xbbb18a, [0, 0.237 + i * 0.067, 0.126 + 0.007 * Math.sin(i)], [0.012, 0.012, 0.008], f.satin);
    if (us) {
      b.round(0x7e744e, [0, 0.311, -0.168], [0.287, 0.31, 0.147], 0.036, f.matte);
      b.box(0x8c835b, [0, 0.392, -0.235], [0.273, 0.125, 0.047]);
      for (const x of [-0.092, 0.092]) b.box(0x564835, [x, 0.302, -0.251], [0.024, 0.259, 0.021]);
    } else if (!officer) {
      b.cyl(0x414840, [0, 0.241, -0.174], 0.067, 0.28, 'x', f.matte, 10);
      for (const x of [-0.095, 0.095]) b.cyl(web, [x, 0.241, -0.174], 0.071, 0.022, 'x', f.matte, 9);
      b.box(0x6d6346, [-0.085, 0.098, -0.143], [0.177, 0.166, 0.105]);
    }
  });
}

function legs(kit, b, p, u, pose) {
  const running = pose === 'run', prone = pose === 'prone', f = kit.finish;
  for (const s of [1, -1]) {
    const k = s > 0 ? 'l' : 'r', hip = offset(p.hip, s * 0.091);
    const knee = running ? [hip[0], ...leg.knee] : p[k + 'k'];
    const foot = running ? [hip[0], ...leg.ankle] : p[k + 'f'];
    const step = (joint, at, draw) => running ? b.move(runningStep(joint, at, s), draw) : draw();
    step('hip', hip, () => {
      limb(kit, b, u.pants, hip, knee, [[-0.09, 0.089], [0.2, 0.099, 0.115], [0.75, 0.084],
        [0.92, 0.089], [1.035, 0.081], [1.126, 0.035], [1.13, 0.002]], 8);
      step('knee', knee, () => {
        limb(kit, b, u.pants, knee, foot, [[-0.067, 0.068], [0.094, 0.081], [0.24, 0.075], [0.3, 0.082], [0.42, 0.066]]);
        const gaiter = u.us ? 0x91845a : u.boot;
        limb(kit, b, gaiter, knee, foot, [[0.33, 0.077], [0.62, 0.07], [0.84, 0.05], [0.9, 0.057], [1, 0.052]]);
        for (const t of u.us ? [0.34, 0.6, 0.78] : [0.32]) {
          const r = 0.08 - (t - 0.34) * 0.052;
          limb(kit, b, u.us ? 0x63583b : 0x392f2a, knee, foot, [[t, r], [t + 0.034, r]]);
        }
        // Tuck the rear toe under a kneeling figure, splay the boots when lying down.
        const tilt = prone ? -0.125 : pose === 'kneel' && s < 0 ? 1.18 : 0;
        step('ankle', foot, () => b.stamp(foot, [tilt, s * (prone ? 2.62 : 0.13), 0], () => {
          kit.sections(b, u.boot, [[-0.049, 0.065, 0.141, 0, 0.05], [-0.007, 0.062, 0.138, 0, 0.05],
            [0.025, 0.061, 0.115, 0, 0.025], [0.057, 0.052, 0.073], [0.09, 0.055, 0.06]], 8);
          kit.sections(b, 0x211c1a, [[-0.07, 0, 0, 0, 0.05], [-0.069, 0.067, 0.149, 0, 0.05],
            [-0.041, 0.068, 0.146, 0, 0.05], [-0.041, 0.044, 0.097, 0, 0.05]], 8);
        }));
      });
    });
  }
}

function arm(kit, b, u, shoulder, elbow, hand, signal) {
  const { coat, skin } = u;
  const sleeve = [
    [-0.25, 0], [-0.173, 0.055], [-0.046, 0.077], [0.21, 0.083], [0.59, 0.072],
    [0.79, 0.063], [0.91, 0.071], [1, 0.072], [1.12, 0.062], [1.24, 0.067],
    [1.6, 0.064], [1.725, 0.055], [1.817, 0.043],
  ];
  kit.sections(b, coat, sleeve.map(([t, r]) => {
    const [x, y, z] = t <= 1 ? mix(shoulder, elbow, t) : mix(elbow, hand, t - 1);
    return [y, r, r, x, z];
  }), 8, kit.finish.matte, (pt, a, i) => {
    if (i >= 3 && i < 10) pt.y += 0.009 * Math.sin(3 * a + i);
  }, sleeve.length - 1);
  limb(kit, b, u.us ? 0x594e32 : 0x434a3c, elbow, hand, [[0.745, 0.059], [0.87, 0.057], [0.89, 0.026]]);
  const palm = mix(elbow, hand, 0.817);
  limb(kit, b, skin, palm, hand, [[0, 0.032], [0.72, 0.043], [1.21, 0.046], [1.55, 0.035], [1.78, 0]]);
  b.stone(skin, offset(up(hand, 0.026), hand[0] < 0 ? 0.027 : -0.027), [0.02, 0.023, 0.043]);
  if (signal) b.rod(skin, up(hand, 0.022), [hand[0] + 0.023, hand[1] + 0.061, hand[2] + 0.092], 0.012, kit.finish.matte, 6);
}

function equipment(kit, b, u, p, weapon, timing) {
  const f = kit.finish, wood = u.us ? 0x78442b : 0x744b31, iron = 0x292d2f, m = f.satin;
  const a = p.g0, end = p.g1, [dx, dy, dz] = end.map((v, i) => v - a[i]), length = Math.hypot(dx, dy, dz);
  b.stamp(a, Math.atan2(dx, dz), () => b.stamp(O, [-Math.asin(dy / length), 0, 0], [1, 1, length], () => {
    const tube = (c, l, r, w, h = 0) => b.cyl(c, [0, h, (l + r) / 2], w, r - l, 'z', m, 8);
    if (weapon === 'shell') {
      kit.turned(b, 0xaa8340, O, [[0.08, 0], [0.08, 0.061], [0.103, 0.061], [0.11, 0.054], [0.639, 0.047]], 'z', m, 10);
      kit.turned(b, 0x46482f, O, [[0.638, 0.048], [0.788, 0.047], [0.922, 0.016], [0.951, 0]], 'z', m, 10);
      return;
    }
    if (weapon === 'tube') {
      const c = u.us ? 0x4a5139 : 0x927c4f;
      tube(c, -0.55, 0.75, 0.047, 0.055);
      for (const z of [-0.51, 0.17, 0.59]) tube(iron, z, z + 0.026, 0.051, 0.055);
      b.box(iron, [0, -0.045, 0.23], [0.038, 0.14, 0.055], m, [-0.21, 0, 0]);
      b.box(iron, [0, 0.14, 0.19], [0.022, 0.092, 0.026], m);
      if (u.us) {
        tube(0x161715, 0.748, 0.751, 0.039, 0.055);
        tube(wood, 0.44, 0.59, 0.054, 0.055);
      } else kit.turned(b, c, [0, 0.055, 0], [[0.68, 0.04], [0.82, 0.078], [0.939, 0.074], [1.046, 0.02]], 'z', m, 10);
      return;
    }
    const mg = weapon === 'mg', short = weapon === 'smg';
    const z = mg ? 1.25 : short ? 0.66 : 1;
    b.box(wood, [0, -0.039, 0.073], [0.048, 0.085, 0.267], f.matte, [0.136, 0, 0]);
    b.box(iron, [0, -0.058, -0.062], [0.051, 0.09, 0.018], m);
    b.box(wood, [0, -0.019, 0.238], [0.047, 0.056, 0.16]);
    b.box(iron, [0, 0.01, 0.377], [0.054, mg ? 0.092 : 0.049, 0.277], m);
    b.box(iron, [0, -0.048, 0.303], [0.027, 0.039, 0.075], m);
    b.box(iron, [0, -0.066, 0.406], [0.039, short ? 0.236 : 0.076, 0.067], m, [-0.07, 0, 0]);
    tube(iron, 0.41, z, mg ? 0.027 : 0.014);
    tube(iron, z - 0.054, z, mg ? 0.034 : 0.019);
    b.box(iron, [0, 0.028, z - 0.062], [0.018, 0.064, 0.022], m);
    b.box(iron, [0, 0.039, 0.37], [0.037, 0.033, 0.045], m);
    if (mg) {
      b.box(u.us ? 0x4c5136 : 0x57604c, [0.093, -0.034, 0.382], [0.132, 0.129, 0.18]);
      for (let i = 0; i < 5; i++) b.box(0xb19350, [0.04 + i * 0.023, 0.044, 0.37], [0.017, 0.014, 0.077], m);
      for (const x of [-0.15, 0.15]) b.rod(iron, [0, 0, 0.956], [x, -0.349, 1], 0.012, m, 5);
      for (let i = 0; i < 6; i++) tube(0x4d4e4c, 0.58 + 0.08 * i, 0.611 + 0.08 * i, 0.029);
    } else if (!short) {
      b.box(wood, [0, -0.017, 0.656], [0.048, 0.042, 0.36]);
      for (const v of [0.546, 0.786]) tube(iron, v, v + 0.022, 0.033, -0.009);
      for (const k of [0, 1]) b.rod(0x60452e, [0.021, -0.142, 0.47], [0.021, -0.044, k ? 0.788 : 0.106], 0.008, f.matte, 4);
    }
  }));
  if (timing) flash(kit, b, a, mix(a, end, weapon === 'mg' ? 1.25 : 1), weapon === 'mg' ? 0.42 : 0.4, timing);
}

export function soldier(kit, b, { side = 'us', pose = 'stand', weapon = 'rifle', cap = false, fire = false, start = 0.39 } = {}) {
  const u = uniform(side === 'us', cap), p = { ...POSES[pose] }, running = pose === 'run', prone = pose === 'prone';
  // A small pool of shade at each contact stays visible in the shade of
  // a house too. Moving figures already have one that follows their walk.
  if (!running) {
    const contact = (x, z, w, d) => b.plane(0, [x, 0.018, z], w, d, kit.finish.shadow, [-PI / 2, 0, 0]);
    if (prone) contact(0, -0.56, 0.747, 2.23);
    else {
      for (const [x, , z] of [p.lf, p.rf]) contact(x, z + 0.025, 0.408, 0.58);
      if (pose === 'kneel') contact(p.rk[0], -0.1, 0.453, 0.83);
    }
  }
  const armed = p.g0 && weapon !== 'none', mg = weapon === 'mg';
  const aiming = armed && (pose === 'stand' || pose === 'kneel');
  if (aiming) {
    // Drop the cheek to the stock and bring the sights up to eye level.
    const tube = weapon === 'tube';
    p.head = offset(up(p.head, tube ? -0.035 : -0.062), tube ? -0.013 : -0.057);
    p.g0 = up(p.g0, tube ? 0.028 : 0.079);
    p.g1 = up(p.g1, tube ? 0.028 : 0.062);
    p.le = up(p.le, 0.065);
    p.re = up(p.re, 0.08);
  }
  const timing = armed && fire && (mg || weapon === 'rifle') ? { seconds: mg ? 1.23 : 4.65, start } : null;
  legs(kit, b, p, u, pose);
  const waist = running
    ? runningStep('shoulders', p.hip)
    : { does: 'sway', at: p.hip, axis: 'y', angle: prone ? 0.021 : armed ? 0.066 : 0.121, seconds: 6.8, start };
  const upper = () => {
    tunic(kit, b, p, u);
    const chin = up(p.head, -0.103);
    b.rod(u.skin, up(p.chest, 0.051), up(chin, 0.062), 0.056, kit.finish.matte, 9);
    head(kit, b, chin, u, running ? 0.1 : armed ? 0.052 : 0.34, start + 0.3);
    for (const s of [1, -1]) {
      const k = s > 0 ? 'l' : 'r', signal = pose === 'point' && s > 0;
      const shoulder = offset(up(p.chest, 0.045), s * 0.168);
      const hand = armed ? up(mix(p.g0, p.g1, s > 0 ? (running ? 0.67 : 0.54) : 0.24), weapon === 'tube' ? -0.004 : -0.035) : p[k + 'h'];
      const draw = () => arm(kit, b, u, shoulder, p[k + 'e'], hand, signal);
      if (signal || !armed) b.move({ does: 'sway', axis: 'x', at: shoulder, angle: signal ? 0.31 : 0.13, seconds: signal ? 3.2 : 4.7, start: start + s * 0.13 }, draw);
      else draw();
    }
    if (armed) equipment(kit, b, u, p, weapon, timing);
  };
  b.move(waist, () => {
    if (timing) b.move({ does: 'pulse', ...timing, duration: mg ? 0.226 : 0.41, axis: 'x', at: p.hip,
      angle: prone ? -0.009 : -0.032, by: [0, 0, mg ? -0.024 : -0.034] }, upper);
    else upper();
  });
}
