import { folk } from './folk.js';

// A skater, who sways from one foot to the other. Where one glides along is up to the walk of kit.put.
export function onSkates(kit, b, pose, look) {
  const { swing = 0, ...body } = POSES[pose], push = (angle, start) => ({ does: 'swing', angle, seconds: 2.4, start });
  b.move({ does: 'sway', axis: 'z', angle: 0.085, seconds: 2.4 }, () =>
    folk(kit, b, { skates: true, ...body, ...look, ...(swing ? { moves: { legL: push(swing, 0), legR: push(swing, 0.5), armL: push(swing, 0.5), armR: push(swing, 0) } } : {}) }),
  );
}
// Skis and poles. "feet" and "hands" say how far forward the left and the right one are.
export function skis(kit, b, color, feet, hands) {
  const { satin } = kit.finish;
  [1, -1].forEach((e, i) => {
    const f = feet[i], h = hands[i];
    b.box(color, [0.12 * e, 0.03, f + 0.1], [0.07, 0.03, 1.8], satin);
    b.rod(color, [0.12 * e, 0.03, f + 1.0], [0.12 * e, 0.16, f + 1.16], 0.03, satin, 5);
    b.rod(0x3a3d42, [0.3 * e, 1.2, h], [0.36 * e, 0, h - 0.45], 0.013, satin, 5);
  });
}
export const POSES = {
  glide: { lean: 0.42, tilt: 0.08, hem: 0.66, footL: [0.08, 0.04, 0.05], footR: [-0.14, 0.5, -0.72], handL: [0.72, 1.32, -0.02], handR: [-0.7, 1.4, 0.08] },
  push: { swing: 0.42, lean: 0.5, drop: 0.08, hem: 0.72, footL: [0.12, 0.04, 0.02], footR: [-0.12, 0.04, 0.02], handL: [0.34, 1.0, 0.05], handR: [-0.34, 1.0, 0.05] },
  easy: { swing: 0.2, lean: 0.14, hem: 0.5, footL: [0.1, 0.04, 0.02], footR: [-0.12, 0.04, 0.02], handL: [0.5, 1.05, 0.05], handR: [-0.5, 1.05, 0.1] },
  spin: { lean: 0.02, hem: 0.6, footL: [0.03, 0.04, 0], footR: [-0.1, 0.42, -0.3], handL: [0.2, 1.95, 0.02], handR: [-0.2, 1.95, 0.02] },
};
