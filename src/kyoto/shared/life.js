// Everyone and everything that moves by itself: people on a walk, koi in the pond.
import { person } from './people.js';
import { dressed } from './crowd.js';

// A walk there on one side of a way and back on the other, so that nobody meets anyone face to face.
// "way" is a list of [x, z] or [x, y, z] in the middle of the way.
export function there(kit, way, half) {
  const at = way.map((p) => (p.length === 3 ? p : [p[0], kit.y(p[0], p[1]) + 0.09, p[1]]));
  const side = (list) => list.map((p, i) => {
    const a = list[Math.max(0, i - 1)], e = list[Math.min(list.length - 1, i + 1)], l = Math.hypot(e[0] - a[0], e[2] - a[2]) || 1;
    return [p[0] - ((e[2] - a[2]) / l) * half, p[1], p[2] + ((e[0] - a[0]) / l) * half];
  });
  return [...side(at), ...side([...at].reverse())];
}
// People one behind the other on a walk. Two names in one place go side by side.
export function promenade(kit, b, path, people, { speed = 0.85, start = 0, first = 0 } = {}) {
  people.forEach((who, i) => [who].flat().forEach((kind, k, all) => {
    const look = dressed(kind, first + i * 2 + k), small = kind === 'child';
    b.move({ does: 'travel', path, closed: true, speed, start: start + (i + 0.16 * Math.sin(i * 2.4)) / people.length, right: all.length > 1 ? (k - 0.5) * 0.66 : 0.18 * Math.sin(i * 1.7) }, () =>
      person(kit, b, { ...look, prop: small || look.prop === 'phone' || look.prop === 'camera' ? undefined : look.prop, walk: true }));
  }));
}
// Koi that glide round a pond. "round" gives the way for a share of the pond's size: [x, y, z] at an angle.
export function koi(kit, b, { count, at }) {
  const r = kit.random(12), { satin } = kit.finish;
  const coats = [[0xf4efe6, 0xd8481f], [0xe07a1c, 0xe07a1c], [0xf6f1e8, 0x1d1c1e], [0xd9431e, 0xf4efe6], [0xe9b23a, 0xe9b23a], [0xf4efe6, 0xd8481f]];
  for (let i = 0; i < count; i++) {
    const share = 0.3 + 0.5 * ((i * 0.618) % 1), wob = 0.06 + r() * 0.08, lobes = 2 + (i % 3), turn = r() * kit.TAU, size = 0.8 + r() * 0.6;
    const path = Array.from({ length: 80 }, (_, k) => { const a = (k / 80) * kit.TAU; return at(a, share * (1 + wob * Math.sin(a * lobes + turn))); });
    const [main, spots] = coats[i % coats.length];
    b.move({ does: 'travel', path, closed: true, speed: (i % 2 ? 1 : -1) * (0.42 + r() * 0.3), start: r(), shadow: false }, () =>
      b.stamp([0, 0, 0], 0, size, () => {
        const fish = (color, z, wide, high, long) => b.ball(color, [0, 0, z], [wide, high, long], satin);
        fish(main, 0.1, 0.085, 0.05, 0.24); b.ball(spots, [0, 0.022, 0.12], [0.06, 0.036, 0.09], satin); b.ball(spots, [0.01, 0.012, -0.08], [0.052, 0.034, 0.07], satin);
        for (const s of [-1, 1]) b.stone(main, [s * 0.1, 0, 0.12], [0.075, 0.008, 0.035], satin, [0, s * 0.5, 0]);
        // The back half swings from side to side.
        b.move({ does: 'swing', at: [0, 0, -0.04], axis: 'y', angle: 0.34, seconds: 1.3, start: i * 0.37 }, () => {
          fish(main, -0.14, 0.055, 0.036, 0.16);
          b.move({ does: 'swing', at: [0, 0, -0.26], axis: 'y', angle: 0.5, seconds: 1.3, start: i * 0.37 - 0.2 }, () => { b.stone(main, [0, 0.004, -0.36], [0.018, 0.05, 0.12], satin); b.stone(spots, [0, 0.008, -0.38], [0.07, 0.008, 0.09], satin); });
        });
      }));
  }
}
