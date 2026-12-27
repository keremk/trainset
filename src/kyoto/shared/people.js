// Painted figures, about 1.65 m, facing +z. Kimono, suits, uniforms, school dress.
// "walk" swings legs and arms with the ground covered. "sweep" swings the broom.
import { skins, tone } from './skin.js';
import { bead } from './leaf.js';
export function person(kit, b, o = {}) {
  const S = skins(kit), { matte, satin } = kit.finish;
  const { style = 'casual', main = 0x5a6f8c, second = 0x3a3f48, sash = 0xd9b45a, collar = 0xf2ece0, skin = 0xe8bf9c, hair = 0x1d1815, stride = 0.1, size = 1, hat, prop, lean = 0, walk = false, sweep = false, bag, bun, flower, long } = o;
  const ball = (c, at, r, m) => bead(kit, b, c, at, r, m, 1);
  // A part that swings with every step
  const step = (joint, side, at, angle, draw) => (walk ? b.move({ does: 'step', joint, side, at, ...(angle ? { angle } : {}) }, draw) : draw());
  const loft = (rings, c, m = matte) => b.add(kit.loft(rings.map(([y, rx, rz, dz = 0]) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * kit.TAU; return [Math.cos(a) * rx, y, -Math.sin(a) * rz + dz]; })), 0xffffff), c, [0, 0, 0], [1, 1, 1], m);
  b.stamp([0, 0, 0], [lean, 0, 0], [size, size, size], () => step('body', 1, [0, 0, 0], 0, () => {
    const kimono = style === 'kimono', robe = style === 'robe';
    const hand = (s, h, z, x = 0.25) => {
      const sh = [s * 0.18, 1.38, 0], el = [s * (x + 0.02), (1.38 + h) / 2 - 0.04, z * 0.35], ha = [s * x * 0.9, h, z];
      if (kimono || robe) {
        ball(main, sh, [0.066, 0.066, 0.066], matte); b.rod(main, sh, el, 0.064, matte, 8); ball(main, el, [0.064, 0.064, 0.064], matte); b.rod(main, el, ha, 0.06, matte, 8);
        b.box(main, [s * x, h - 0.12, z * 0.75], [0.06, 0.36, 0.3], matte, [0, 0, s * 0.08]);
        b.box(collar, [s * x, h - 0.28, z * 0.75], [0.065, 0.03, 0.3], matte, [0, 0, s * 0.08]);
      } else { ball(main, sh, [0.056, 0.056, 0.056], matte); b.rod(main, sh, el, 0.053, matte, 8); ball(main, el, [0.053, 0.053, 0.053], matte); b.rod(main, el, [ha[0], ha[1] + 0.02, ha[2] * 0.92], 0.045, matte, 8); }
      ball(style === 'staff' ? 0xf8f8f4 : skin, ha, [0.04, 0.05, 0.045], matte);
      return ha;
    };
    if (kimono || robe) {
      loft([[0.07, 0.17, 0.14], [0.35, 0.18, 0.145], [0.75, 0.19, 0.15], [0.98, 0.185, 0.145], [1.12, 0.165, 0.125], [1.3, 0.18, 0.125], [1.4, 0.165, 0.1], [1.47, 0.07, 0.07]], main);
      b.box(tone(main, 0x000000, 0.28), [0.05, 0.5, 0.147], [0.015, 0.86, 0.02], matte, [0, 0, 0.05]);
      b.cyl(sash, [0, 1.1, 0], 0.172, kimono && !long ? 0.2 : 0.09, 'y', satin, 16, 0.17);
      if (kimono && !long) { b.round(sash, [0, 1.12, -0.18], [0.27, 0.25, 0.11], 0.04, satin); b.box(tone(sash, 0xb02a3a, 0.6), [0, 1.1, 0.008], [0.315, 0.03, 0.27], satin); }
      for (const s of [-1, 1]) b.box(collar, [s * 0.05, 1.36, 0.11], [0.035, 0.24, 0.02], matte, [-0.1, 0, -s * 0.42]);
      for (const s of [-1, 1]) step('hip', s, [s * 0.075, 0.9, 0], 0.2, () => { const z = walk ? 0.03 : 0.05 + s * stride * 0.4; b.round(0xf4f1ea, [s * 0.075, 0.055, z], [0.085, 0.07, 0.22], 0.03, matte); b.round(0x7a4a2c, [s * 0.075, 0.015, z], [0.1, 0.03, 0.25], 0.01, matte); });
      if (o.pattern) { const r = kit.random(7); for (let i = 0; i < 26; i++) { const a = r() * kit.TAU, y = 0.12 + r() * 0.75; bead(kit, b, o.pattern, [Math.cos(a) * 0.185, y, Math.sin(a) * 0.148], [0.028, 0.028, 0.028], matte); } }
    } else {
      const skirt = style === 'school' || style === 'dress';
      for (const s of [-1, 1]) {
        const far = s * (walk ? 0.04 : stride), hip = [s * 0.085, 0.88, 0], k = [s * 0.085, 0.45, far * 0.6 + 0.02], f = [s * 0.085, 0.07, far];
        step('hip', s, hip, skirt ? 0.3 : 0.4, () => {
          b.rod(skirt ? skin : second, hip, k, skirt ? 0.055 : 0.083, matte, 8);
          step('knee', s, k, 0, () => {
            b.rod(skirt ? (o.socks ?? 0x22262e) : second, k, f, skirt ? 0.045 : 0.066, matte, 8);
            b.round(o.shoes ?? 0x241e1b, [s * 0.085, 0.04, far + 0.05], [0.09, 0.08, 0.25], 0.03, satin);
          });
        });
      }
      if (skirt) loft([[style === 'dress' ? 0.38 : 0.52, 0.23, 0.2], [0.75, 0.2, 0.165], [0.98, 0.15, 0.115]], style === 'dress' ? main : second);
      loft([[long ? 0.5 : 0.82, long ? 0.2 : 0.165, long ? 0.16 : 0.125], [0.96, 0.165, 0.125], [1.1, 0.158, 0.115], [1.3, 0.19, 0.13], [1.4, 0.175, 0.105], [1.47, 0.07, 0.07]], main);
      if (style === 'suit' || style === 'staff') { b.box(0xf4f3ee, [0, 1.32, 0.122], [0.075, 0.22, 0.02], matte, [-0.12, 0, 0]); b.box(o.tie ?? 0x8a2f36, [0, 1.3, 0.134], [0.032, 0.22, 0.012], matte, [-0.12, 0, 0]); }
      if (style === 'staff') for (let i = 0; i < 3; i++) bead(kit, b, 0xd8b24a, [0.05, 1.18 - i * 0.1, 0.128], [0.012, 0.012, 0.012], S.gold);
      if (style === 'school') { b.box(0xf4f3ee, [0, 1.4, -0.06], [0.3, 0.1, 0.14], matte, [0.3, 0, 0]); b.box(0xb3303a, [0, 1.3, 0.13], [0.12, 0.07, 0.02], matte); }
    }
    // Head
    b.cyl(skin, [0, 1.49, 0], 0.045, 0.09, 'y', matte, 8);
    ball(o.powder ? 0xf6efe8 : skin, [0, 1.62, 0.008], [0.088, 0.115, 0.1], matte);
    ball(hair, [0, 1.645, -0.02], [0.098, 0.112, 0.104], matte);
    if (bun) { ball(hair, [0, 1.735, -0.055], [0.075, 0.06, 0.07], matte); for (const s of [-1, 1]) if (o.powder) ball(hair, [s * 0.085, 1.63, -0.02], [0.045, 0.075, 0.07], matte); }
    if (o.locks) ball(hair, [0, 1.5, -0.075], [0.085, 0.15, 0.05], matte);
    if (flower) for (let i = 0; i < 4; i++) bead(kit, b, flower, [0.085, 1.72 - i * 0.035, -0.02 + 0.02 * (i % 2)], [0.025, 0.025, 0.025], matte);
    if (hat === 'cap') { b.cyl(main, [0, 1.735, -0.01], 0.105, 0.06, 'y', matte, 14, 0.125); b.box(0x16181c, [0, 1.71, 0.1], [0.15, 0.014, 0.09], satin, [0.2, 0, 0]); b.cyl(0xc23b32, [0, 1.71, -0.01], 0.108, 0.025, 'y', matte, 14); }
    if (hat === 'straw') { b.cyl(0xcbb27a, [0, 1.73, 0], 0.3, 0.17, 'y', S.wood, 16, 0.03); }
    if (hat === 'sun') { b.cyl(o.hatColor ?? 0xe9dcc0, [0, 1.7, 0], 0.2, 0.02, 'y', matte, 16); b.cyl(o.hatColor ?? 0xe9dcc0, [0, 1.75, 0], 0.105, 0.1, 'y', matte, 14, 0.09); }
    // Arms and what they hold
    if (prop === 'umbrella') {
      const h = hand(1, 1.12, 0.2), top = [0.17, 2.18, 0.12], c = o.umbrella ?? 0xb93a3a; hand(-1, 0.98, 0.1);
      b.rod(0x5b3a22, [h[0], 0.98, h[2]], top, 0.014, S.wood, 5);
      b.cyl(c, [0.17, 2.05, 0.12], 0.62, 0.25, 'y', S.cloth, 20, 0.03); b.ring(0xf1e8d4, [0.17, 1.985, 0.12], 0.44, 0.012, 'y', S.cloth); bead(kit, b, 0x2b1d14, [0.17, 2.19, 0.12], [0.03, 0.04, 0.03], matte);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * kit.TAU; b.rod(0x8a6a42, [0.17, 2.0, 0.12], [0.17 + Math.cos(a) * 0.58, 1.945, 0.12 + Math.sin(a) * 0.58], 0.006, S.wood, 3); }
    } else if (prop === 'camera') { hand(1, 1.5, 0.22, 0.1); hand(-1, 1.5, 0.22, 0.1); b.box(0x1b1d20, [0, 1.56, 0.24], [0.15, 0.09, 0.06], satin); b.cyl(0x1b1d20, [0, 1.56, 0.3], 0.035, 0.08, 'z', satin, 12); }
    else if (prop === 'phone') { hand(1, 1.2, 0.26, 0.1); hand(-1, 0.86, 0.02); b.box(0x14171b, [0.06, 1.25, 0.29], [0.075, 0.15, 0.012], satin, [-0.5, 0, 0]); }
    else if (prop === 'pick') { hand(1, 0.9, 0.36, 0.12); hand(-1, 0.86, 0.3, 0.14); }
    else if (prop === 'suitcase') { const h = hand(1, 0.92, -0.2, 0.26); hand(-1, 0.86, 0.12); b.round(o.caseColor ?? 0x9db4bd, [h[0] + 0.03, 0.36, h[2] - 0.16], [0.4, 0.58, 0.25], 0.04, satin); for (const s of [-1, 1]) { b.rod(0xaab0b2, [h[0] + 0.03 + s * 0.1, 0.64, h[2] - 0.12], [h[0] + 0.03 + s * 0.1, 0.94, h[2] - 0.03], 0.01, kit.finish.metal, 5); b.cyl(0x1b1c1e, [h[0] + 0.03 + s * 0.14, 0.04, h[2] - 0.16], 0.04, 0.03, 'x', satin, 8); } }
    else if (prop === 'case') { hand(1, 0.86, 0.02); hand(-1, 0.86, 0.04); b.round(0x2e2620, [0.25, 0.68, 0.02], [0.1, 0.3, 0.42], 0.03, satin); }
    else if (prop === 'point') { hand(1, 1.42, 0.5, 0.2); hand(-1, 0.86, 0.02); }
    else if (prop === 'flag') { const h = hand(1, 1.5, 0.3, 0.22); hand(-1, 0.86, 0.02); b.rod(0x9a7a4a, [h[0], 1.42, h[2]], [h[0], 2.15, h[2]], 0.01, S.wood, 4); b.box(0xe2b23a, [h[0] + 0.14, 2.03, h[2]], [0.28, 0.2, 0.012], S.cloth); }
    else if (prop === 'fan') { hand(1, 1.24, 0.24, 0.14); hand(-1, 1.02, 0.14); b.cyl(0xf0e2e6, [0.12, 1.36, 0.28], 0.13, 0.008, 'z', S.cloth, 14); }
    else if (prop === 'broom') { const swept = sweep ? (draw) => b.move({ does: 'swing', at: [0, 1.2, 0], axis: 'y', angle: 0.42, seconds: 2.4 }, draw) : (draw) => draw(); swept(() => { hand(1, 1.12, 0.24, 0.12); hand(-1, 0.92, 0.26, 0.12); b.rod(0xb99a5c, [0.05, 1.45, 0.16], [-0.05, 0.3, 0.42], 0.015, S.wood, 5); b.cyl(0xa98a4c, [-0.07, 0.15, 0.46], 0.12, 0.32, 'y', S.wood, 8, 0.03); }); }
    else if (prop === 'child') { hand(1, 0.95, 0.02, 0.27); hand(-1, 0.88, 0.06); }
    else if (kimono) for (const s of [1, -1]) hand(s, 0.98, 0.14, 0.14);
    else for (const s of [1, -1]) step('arm', s, [s * 0.18, 1.38, 0], 0.4, () => hand(s, 0.86, walk ? 0.03 : -s * stride * 0.9, 0.24));
    if (bag) { b.round(bag, [0, 1.2, -0.2], [0.3, 0.42, 0.17], 0.06, matte); b.round(tone(bag, 0, 0.3), [0, 1.08, -0.3], [0.2, 0.18, 0.06], 0.03, matte); for (const s of [-1, 1]) b.box(tone(bag, 0, 0.3), [s * 0.1, 1.28, 0.125], [0.03, 0.26, 0.015], matte, [-0.12, 0, 0]); }
    if (kimono && o.purse) b.round(o.purse, [-0.2, 0.84, 0.16], [0.16, 0.14, 0.09], 0.04, satin);
  }));
}
