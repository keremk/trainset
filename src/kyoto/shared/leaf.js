// Foliage from many small leaves on a rounded shape. Normals point outwards, so a bush shades like a bush.
const kept = new Map();
import { tone } from './skin.js';
// "season" is for petals: 'blossom' on a tree turns into red leaves, 'flowers' are gone in autumn.
export function leafSkin(kit, season) {
  const key = 'skin' + (season ?? '');
  if (!kept.has(key)) kept.set(key, kit.material({ season, roughness: 0.95, side: 2, dress: { color: 'diffuseColor.rgb *= .8 + .36 * kHash(floor(kPos.xz * 9.) + floor(kPos.y * 9.));' } }));
  return kept.get(key);
}
// kind: 'leaf' lies on the surface, 'needle' points outwards, 'petal' is a small six-sided flower
export function puff(kit, n = 60, size = 0.16, kind = 'leaf', seed = 1) {
  const key = [n, size, kind, seed].join();
  if (kept.has(key)) return kept.get(key);
  const T = kit.T, r = kit.random(seed * 7 + n), pos = [], nor = [], uv = [], v = (x, y, z) => new T.Vector3(x, y, z);
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * ((i + r()) / n), a = i * 2.39996 + r(), q = Math.sqrt(Math.max(0, 1 - y * y)), d = v(Math.cos(a) * q, y, Math.sin(a) * q), c = d.clone().multiplyScalar(0.8 + 0.26 * r());
    const m = d.clone().add(v(r() - 0.5, r() - 0.4, r() - 0.5).multiplyScalar(kind === 'petal' ? 1.1 : 1.3)).normalize(), u = v(r() - 0.5, r() - 0.5, r() - 0.5).cross(m).normalize(), w = m.clone().cross(u), light = d.clone().add(v(0, 0.35, 0)).normalize();
    const s = size * (0.7 + 0.6 * r());
    let pts;
    if (kind === 'petal') pts = Array.from({ length: 6 }, (_, k) => c.clone().addScaledVector(u, Math.cos((k * kit.TAU) / 6) * s * 0.5 * (k % 2 ? 0.72 : 1)).addScaledVector(w, Math.sin((k * kit.TAU) / 6) * s * 0.5 * (k % 2 ? 0.72 : 1)));
    else if (kind === 'needle') { const t = d.clone().add(v(r() - 0.5, r() - 0.3, r() - 0.5)).normalize(), x = t.clone().cross(m).normalize(); pts = [c.clone().addScaledVector(x, -s * 0.1), c.clone().addScaledVector(x, s * 0.1), c.clone().addScaledVector(t, s)]; }
    else pts = [c.clone().addScaledVector(u, -s * 0.55), c.clone().addScaledVector(w, -s * 0.26), c.clone().addScaledVector(u, s * 0.55), c.clone().addScaledVector(w, s * 0.26)];
    for (let k = 1; k < pts.length - 1; k++) for (const p of [pts[0], pts[k], pts[k + 1]]) { pos.push(p.x, p.y, p.z); nor.push(light.x, light.y, light.z); uv.push(0, 0); }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  kept.set(key, geo);
  return geo;
}
// A leafy cushion with a dark heart
export function cushion(kit, b, at, radii, colors, o = {}) {
  const L = leafSkin(kit), { n = 70, size = 0.16, kind = 'leaf', seed = 1, core = true } = o;
  if (core) b.ball(tone(colors[0], 0x10160c, 0.3), at, radii.map((v) => v * 0.78), kit.finish.matte);
  colors.forEach((c, i) => b.add(puff(kit, n, size / Math.cbrt(radii[0] * radii[1] * radii[2]), kind, seed + i), c, at, radii, L, [0, seed + i * 2, 0]));
}
// Small ball with few faces, for beads, flowers and faces of figures
export function bead(kit, b, color, at, radii, skin, fine = 0) { const key = 'bead' + fine; if (!kept.has(key)) kept.set(key, fine ? new kit.T.SphereGeometry(1, 12, 9) : new kit.T.SphereGeometry(1, 6, 4)); b.add(kept.get(key), color, at, radii, skin ?? kit.finish.matte); }
