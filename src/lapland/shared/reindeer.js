// A reindeer facing +z
export function reindeer(kit, b, { at = [0, 0, 0], turn = 0, size = 1, hide = 0x7a5a42, harness = null, grazing = false, red = false, stride = 0.12, antlers = true } = {}) {
  const c = Math.cos(turn), s = Math.sin(turn), { matte, satin, metal } = kit.finish;
  const P = (x, y, z) => [at[0] + (x * c + z * s) * size, at[1] + y * size, at[2] + (-x * s + z * c) * size];
  const rod = (col, p, q, r, f = matte, n = 8) => b.rod(col, P(...p), P(...q), r * size, f, n);
  const ball = (col, p, r, f = matte) => b.ball(col, P(...p), [r * size, r * size, r * size], f);
  const pale = kit.blend(hide, 0xf1e8da, 0.75), dark = kit.blend(hide, 0x2a1d16, 0.5);
  rod(hide, [0, 1.02, -0.5], [0, 1.05, 0.38], 0.255, matte, 12);
  ball(hide, [0, 1.03, -0.5], 0.265); ball(hide, [0, 1.06, 0.4], 0.27);
  ball(pale, [0, 0.92, -0.05], 0.22); ball(pale, [0, 1.06, -0.73], 0.09); ball(pale, [0, 1.0, 0.56], 0.2);
  const neck = grazing ? [0, 0.72, 0.95] : [0, 1.55, 0.78], nose = grazing ? [0, 0.32, 1.12] : [0, 1.46, 1.18];
  rod(pale, [0, 1.1, 0.45], neck, 0.15, matte, 9);
  ball(hide, neck, 0.135);
  rod(hide, neck, nose, 0.085, matte, 9);
  ball(dark, nose, 0.08);
  b.stone(red ? 0xe0291c : 0x1c1512, P(nose[0], nose[1] + 0.02, nose[2] + 0.08), [0.055 * size, 0.045 * size, 0.045 * size], red ? kit.finish.enamel : satin);
  for (const e of [-1, 1]) {
    b.stone(0x15100d, P(0.085 * e, neck[1] + 0.04, neck[2] + 0.12), [0.022 * size, 0.026 * size, 0.022 * size], satin);
    b.stone(hide, P(0.17 * e, neck[1] + 0.09, neck[2] - 0.06), [0.09 * size, 0.045 * size, 0.04 * size], matte, [0, turn, 0.4 * e]);
    if (antlers) {
      const o = [0.05 * e, neck[1] + 0.12, neck[2] - 0.02], m = [0.3 * e, neck[1] + 0.55, neck[2] - 0.26], t = [0.32 * e, neck[1] + 1.0, neck[2] - 0.02];
      rod(0xd8c6a4, o, m, 0.024, satin, 5); rod(0xd8c6a4, m, t, 0.02, satin, 5);
      rod(0xd8c6a4, [0.14 * e, neck[1] + 0.28, neck[2] - 0.11], [0.15 * e, neck[1] + 0.42, neck[2] + 0.2], 0.017, satin, 4);
      rod(0xd8c6a4, m, [0.46 * e, neck[1] + 0.8, neck[2] - 0.34], 0.016, satin, 4);
      rod(0xd8c6a4, [0.31 * e, neck[1] + 0.78, neck[2] - 0.14], [0.46 * e, neck[1] + 1.0, neck[2] - 0.12], 0.015, satin, 4);
    }
    for (const [z, f] of [[0.36, stride * e], [-0.5, -stride * e]]) {
      rod(hide, [0.13 * e, 0.9, z], [0.13 * e, 0.48, z + f * 0.7 + (z < 0 ? -0.08 : 0.03)], 0.075, matte, 7);
      rod(dark, [0.13 * e, 0.48, z + f * 0.7 + (z < 0 ? -0.08 : 0.03)], [0.13 * e, 0.06, z + f], 0.045, matte, 7);
      b.stone(0x1c1512, P(0.13 * e, 0.05, z + f + 0.03), [0.07 * size, 0.06 * size, 0.08 * size], satin);
    }
  }
  if (harness !== null) {
    const band = (z, y, r) => { for (let i = 0; i < 14; i++) { const a = (i / 14) * kit.TAU, q = ((i + 1) / 14) * kit.TAU; rod(harness, [Math.cos(a) * r, y + Math.sin(a) * r, z], [Math.cos(q) * r, y + Math.sin(q) * r, z], 0.028, satin, 4); } };
    band(0.18, 1.04, 0.275); band(-0.2, 1.03, 0.275);
    for (const e of [-1, 1]) { rod(harness, [0.28 * e, 1.06, 0.18], [0.28 * e, 1.02, -0.72], 0.02, satin, 4); }
    for (let i = 0; i < 5; i++) b.stone(0xe3b84a, P(Math.sin((i - 2) * 0.5) * 0.17, 1.25 - Math.cos((i - 2) * 0.5) * 0.17, 0.62), [0.035 * size, 0.035 * size, 0.035 * size], metal);
  }
  return P;
}
