import { folk } from './folk.js';
// The same finishes as usual, but every point moves as the shader line `vertex` says
export function moved(kit, vertex, normal) {
  const made = {};
  const get = (name, look, glow) => (made[name] ??= kit.material({ ...look, dress: { vertex, ...(normal ? { normal } : {}), ...(glow ? { glow: `totalEmissiveRadiance += vec3(${glow}) * (.45 + 2.4 * kNight);` } : {}) } }));
  const looks = { metal: { roughness: 0.32, metalness: 0.8 }, chrome: { roughness: 0.2, metalness: 0.9 }, steel: { roughness: 0.4, metalness: 0.7 }, enamel: { roughness: 0.3 }, matte: { roughness: 0.95 }, boards: { roughness: 0.75 } };
  const glows = { lights: '1., .74, .40', lantern: '1., .66, .30', red: '1., .14, .06', green: '.10, .9, .25', blue: '.15, .4, 1.' };
  return {
    kit: Object.create(kit, { finish: { value: new Proxy({}, { get: (_, n) => get(looks[n] ? n : 'satin', looks[n] ?? { roughness: 0.6 }) }) } }),
    F: new Proxy({}, { get: (_, n) => (glows[n] ? get('glow-' + n, { roughness: 0.5 }, glows[n]) : get('matte', looks.matte)) }),
  };
}
// A person who circles on an ellipse. It is drawn far below the ground, and the shader lifts and moves it,
// so that no shadow stays behind at the place where it was drawn.
export function glider(kit, { x, z, y, rx, rz, start, speed, sway = 0.3, pose }) {
  const DOWN = -12;
  const move = `float ga = uStart + kTime * uSpeed; vec2 gt = normalize(vec2(-uRx * sin(ga), uRz * cos(ga))) * sign(uSpeed);`;
  const m = kit.material({
    roughness: 0.75,
    dress: {
      uniforms: { uStart: start, uSpeed: speed, uRx: rx, uRz: rz },
      vertex: `${move} vec2 gc = vec2(${x.toFixed(2)}, ${z.toFixed(2)}); vec2 gp = transformed.xz - gc;
        float gs = ${sway.toFixed(2)} * sin(kTime * 2.1 + uStart * 7.);
        gp.x += (transformed.y - (${DOWN.toFixed(1)})) * gs * .22 + gs;
        transformed.xz = gc + vec2(uRx * cos(ga), uRz * sin(ga)) + gp.x * vec2(gt.y, -gt.x) + gp.y * gt;
        transformed.y += ${(y - DOWN).toFixed(3)};`,
      normal: `${move} vec3 gn = normal * mat3(viewMatrix); gn = vec3(gn.x * gt.y + gn.z * gt.x, gn.y, -gn.x * gt.x + gn.z * gt.y); normal = normalize(mat3(viewMatrix) * gn);`,
    },
  });
  const b = kit.batch('Skaters'), finish = new Proxy({}, { get: () => m });
  folk(Object.create(kit, { finish: { value: finish } }), b, { at: [x, DOWN, z], skates: true, cloth: m, ...pose });
  b.cyl(0x86a9bb, [x, DOWN + 0.006, z - 0.05], 0.36, 0.008, 'y', m, 16);
  // Specks at the corners keep the skater in the picture wherever they are
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const up of [0, y - DOWN + 2]) b.stone(0xffffff, [x + sx * (rx + 2), DOWN + up, z + sz * (rz + 2)], [0.001, 0.001, 0.001], m);
}
export const POSES = {
  glide: { lean: 0.42, tilt: 0.08, hem: 0.66, footL: [0.08, 0.04, 0.05], footR: [-0.14, 0.5, -0.72], handL: [0.72, 1.32, -0.02], handR: [-0.7, 1.4, 0.08] },
  push: { lean: 0.5, drop: 0.08, hem: 0.72, footL: [0.1, 0.04, 0.2], footR: [-0.34, 0.12, -0.6], handL: [0.26, 1.05, -0.32], handR: [-0.28, 1.2, 0.42] },
  easy: { lean: 0.14, hem: 0.5, footL: [0.1, 0.04, 0.14], footR: [-0.14, 0.12, -0.32], handL: [0.5, 1.05, 0.05], handR: [-0.5, 1.05, 0.1] },
  spin: { lean: 0.02, hem: 0.6, footL: [0.03, 0.04, 0], footR: [-0.1, 0.42, -0.3], handL: [0.2, 1.95, 0.02], handR: [-0.2, 1.95, 0.02] },
};
