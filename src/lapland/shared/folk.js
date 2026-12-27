// The colors of a knitted hat: the wool, its lighter edge and the bobble
const light = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), shown = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const mixed = (color, k) => [16, 8, 0].reduce((sum, i) => sum | (Math.round(255 * shown(light(((color >> i) & 255) / 255) * (1 - k) + k)) << i), 0);
export const knit = (color) => [color, mixed(color, 0.25), mixed(color, 0.75)];

// One person, drawn into a batch. Everything goes through P, so a person can lean, turn and shrink.
// Facing +z. Hands and feet are points in the person's own metres.
// "walk" swings legs and arms with the ground covered. "moves" has motions of your own for
// legL, legR, kneeL, kneeR, armL, armR, head and body: one, or a list with the outer one first.
export function folk(kit, b, o = {}) {
  const {
    at = [0, 0, 0], turn = 0, size = 1, lean = 0, tilt = 0, drop = 0,
    coat = 0x9c2b22, trousers = 0x2c313c, boots = 0x2a211b, skin = 0xe3b394, hair = 0x6a4527, mitts = 0x3a2f28, trim = null,
    hat = 0x9c2b22, hatKind = 'beanie', scarf = null, beard = null, hem = 0.62, wide = 1, belt = null,
    handL = [0.3, 0.82, 0.08], handR = [-0.3, 0.82, 0.08], footL = [0.11, 0, 0.06], footR = [-0.11, 0, -0.04],
    skates = false, longHair = false, cloth = kit.finish.matte, walk = false, moves = {},
  } = o;
  const c = Math.cos(turn), s = Math.sin(turn), { matte, satin } = kit.finish;
  const P = ([x, y, z]) => {
    const u = Math.max(0, y - 0.75), X = x + Math.sin(tilt) * u, Z = z + Math.sin(lean) * u, Y = y - drop * kit.smooth(0.1, 0.9, y) - u * (1 - Math.cos(lean));
    return [at[0] + (X * c + Z * s) * size, at[1] + Y * size, at[2] + (-X * s + Z * c) * size];
  };
  const S = (v) => (Array.isArray(v) ? v.map((q) => q * size) : v * size);
  const ball = (color, p, r, f = matte) => b.ball(color, P(p), S(r), f);
  const limb = (color, p, q, r, f = matte) => b.rod(color, P(p), P(q), S(r), f, 8);
  const steps = walk
    ? {
        body: { does: 'step', joint: 'body' },
        legL: { does: 'step', joint: 'hip', side: 1 }, legR: { does: 'step', joint: 'hip', side: -1 },
        kneeL: { does: 'step', joint: 'knee', side: 1 }, kneeR: { does: 'step', joint: 'knee', side: -1 },
        armL: { does: 'step', joint: 'arm', side: 1, angle: 0.36 }, armR: { does: 'step', joint: 'arm', side: -1, angle: 0.36 },
      }
    : {};
  // Draw a part that turns about a joint, across the way that the person faces
  const part = (name, at, draw) => {
    const all = [moves[name] ?? steps[name] ?? []].flat();
    const axes = { x: [c, 0, -s], y: [0, 1, 0], z: [s, 0, c] };
    const next = (i) => (i < all.length ? b.move({ at: P(at), ...all[i], axis: axes[all[i].axis ?? 'x'] }, () => next(i + 1)) : draw());
    next(0);
  };
  part('body', [0, 0, 0], figure);
  return P;

  function figure() {
    // Legs, boots, skates
    for (const [foot, side] of [[footL, 1], [footR, -1]]) {
      const n = side > 0 ? 'L' : 'R', hip = [0.095 * side * wide, 0.84, 0], ankle = [foot[0], foot[1] + 0.12, foot[2]];
      const knee = [(hip[0] + ankle[0]) / 2 + 0.02 * side, (hip[1] + ankle[1]) / 2, (hip[2] + ankle[2]) / 2 + 0.07];
      part('leg' + n, hip, () => {
        limb(trousers, hip, knee, 0.088, cloth);
        part('knee' + n, knee, () => {
          limb(trousers, knee, ankle, 0.072, cloth);
          limb(boots, [foot[0], foot[1] + 0.07, foot[2] - 0.05], [foot[0], foot[1] + 0.06, foot[2] + 0.13], 0.062, satin);
          limb(boots, [foot[0], foot[1] + 0.06, foot[2] - 0.03], [foot[0] * 0.98 + hip[0] * 0.02, foot[1] + 0.21, foot[2] - 0.025], 0.074, satin);
          if (skates) limb(0xd3d8dc, [foot[0], foot[1] - 0.02, foot[2] - 0.13], [foot[0], foot[1] - 0.02, foot[2] + 0.2], 0.014, kit.finish.chrome);
        });
      });
    }
    // Coat
    const ring = (y, rx, rz, z = 0) => Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * kit.TAU;
      return P([Math.cos(a) * rx * wide, y, z + Math.sin(a) * rz * wide]);
    });
    b.add(kit.loft([ring(hem + 0.02, 0.1, 0.08), ring(hem, 0.235, 0.19), ring(0.98, 0.19, 0.15), ring(1.22, 0.205, 0.15, 0.01), ring(1.37, 0.2, 0.125), ring(1.44, 0.165, 0.1), ring(1.49, 0.085, 0.08), ring(1.52, 0.03, 0.03)], 0xffffff), coat, [0, 0, 0], [1, 1, 1], cloth);
    if (trim !== null) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * kit.TAU;
        b.ball(trim, P([Math.cos(a) * 0.235 * wide, hem + 0.02, Math.sin(a) * 0.19 * wide]), S([0.07, 0.05, 0.07]), matte);
      }
      limb(trim, [0, hem + 0.05, 0.195 * wide], [0, 1.4, 0.135 * wide], 0.035);
    }
    if (belt !== null) {
      const r = ring(1.0, 0.202, 0.162), q = ring(1.07, 0.204, 0.162);
      b.add(kit.loft([r, q], 0xffffff), belt, [0, 0, 0], [1, 1, 1], satin);
      b.box(0xd9ad45, P([0, 1.035, 0.168 * wide]), S([0.1, 0.085, 0.03]), kit.finish.metal, [0, turn, 0]);
    }
    // Arms
    for (const [hand, side] of [[handL, 1], [handR, -1]]) {
      const top = [0.158 * side * wide, 1.355, 0];
      const elbow = [(top[0] + hand[0]) / 2 + 0.06 * side, (top[1] + hand[1]) / 2 - 0.06, (top[2] + hand[2]) / 2 - 0.05];
      part('arm' + (side > 0 ? 'L' : 'R'), top, () => {
        ball(coat, top, [0.076, 0.08, 0.078], cloth);
        ball(coat, elbow, [0.066, 0.066, 0.066], cloth);
        limb(coat, top, elbow, 0.066, cloth);
        limb(coat, elbow, hand, 0.058, cloth);
        if (trim !== null) ball(trim, [hand[0], hand[1], hand[2]], [0.07, 0.06, 0.07]);
        ball(mitts, [hand[0] + (hand[0] - elbow[0]) * 0.16, hand[1] + (hand[1] - elbow[1]) * 0.16, hand[2] + (hand[2] - elbow[2]) * 0.16], [0.056, 0.056, 0.056]);
      });
    }
    part('head', [0, 1.5, 0], head);
  }
  function head() {
    limb(skin, [0, 1.47, 0], [0, 1.56, 0.01], 0.05);
    ball(skin, [0, 1.63, 0.015], [0.1, 0.122, 0.112], satin);
    b.stone(kit.blend(skin, 0xc8705a, 0.4), P([0, 1.62, 0.13]), S([0.02, 0.02, 0.025]), satin);
    for (const e of [-1, 1]) b.stone(0x1d1a18, P([0.038 * e, 1.65, 0.113]), S([0.012, 0.014, 0.01]), satin);
    ball(hair, [0, 1.645, -0.025], [0.112, 0.118, 0.105]);
    if (longHair) ball(hair, [0, 1.5, -0.07], [0.1, 0.16, 0.06]);
    if (beard !== null) {
      ball(beard, [0, 1.545, 0.08], [0.1, 0.1, 0.07]);
      ball(beard, [0, 1.44, 0.11], [0.085, 0.14, 0.055]);
      for (const e of [-1, 1]) b.stone(beard, P([0.04 * e, 1.595, 0.125]), S([0.045, 0.018, 0.02]), matte);
    }
    if (scarf !== null) {
      ball(scarf, [0, 1.49, 0.015], [0.115, 0.055, 0.115]);
      limb(scarf, [0.06, 1.47, 0.1], [0.08, 1.2, 0.17], 0.035);
    }
    if (hatKind === 'beanie') {
      ball(hat, [0, 1.71, -0.005], [0.122, 0.095, 0.124], cloth);
      const [, edge, bobble] = knit(hat);
      ball(bobble, [0, 1.82, -0.01], [0.042, 0.042, 0.042]);
      ball(edge, [0, 1.69, 0.0], [0.127, 0.03, 0.13], cloth);
    } else if (hatKind === 'fur') {
      ball(hat, [0, 1.735, 0], [0.13, 0.075, 0.13]);
      for (const e of [-1, 1]) ball(hat, [0.105 * e, 1.63, 0], [0.035, 0.09, 0.05]);
    } else if (hatKind === 'santa') {
      const cone = (y, r, z, x = 0) => Array.from({ length: 10 }, (_, i) => P([x + Math.cos((i / 10) * kit.TAU) * r, y, z + Math.sin((i / 10) * kit.TAU) * r]));
      b.add(kit.loft([cone(1.7, 0.125, 0), cone(1.8, 0.1, -0.015, 0.01), cone(1.9, 0.065, -0.05, 0.04), cone(1.94, 0.035, -0.09, 0.1), cone(1.9, 0.015, -0.11, 0.15)], 0xffffff), hat, [0, 0, 0], [1, 1, 1], cloth);
      ball(0xf5f2ea, [0, 1.7, 0], [0.14, 0.042, 0.142]);
      ball(0xf5f2ea, [0.16, 1.88, -0.11], [0.045, 0.045, 0.045]);
    } else if (hatKind === 'elf') {
      const cone = (y, r, z) => Array.from({ length: 10 }, (_, i) => P([Math.cos((i / 10) * kit.TAU) * r, y, z + Math.sin((i / 10) * kit.TAU) * r]));
      b.add(kit.loft([cone(1.69, 0.128, 0), cone(1.82, 0.09, -0.01), cone(1.98, 0.045, -0.05), cone(2.08, 0.01, -0.12)], 0xffffff), hat, [0, 0, 0], [1, 1, 1], cloth);
      ball(kit.blend(hat, 0xf4d27a, 0.8), [0, 1.695, 0], [0.136, 0.03, 0.138]);
      ball(0xe6bd4c, [0, 2.08, -0.13], [0.03, 0.03, 0.03], kit.finish.metal);
      for (const e of [-1, 1]) b.stone(skin, P([0.13 * e, 1.65, -0.01]), S([0.06, 0.03, 0.02]), satin, [0, 0, 0.5 * e]);
    }
  }
}
